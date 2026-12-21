using static Derby.Engine.Common;

namespace Derby.Engine;

/// <summary>
/// Pools then elimination. Cars are split at random into pools of 4-8 that each run one
/// round-robin round; the top half of each pool is seeded into the bracket.
/// </summary>
public static class BracketFormat
{
    private const string PoolNames = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

    internal enum OutIn { Pool, Winners, Losers, GrandFinal }

    internal sealed record Eliminated(int Car, int Round, int Place, OutIn Bracket, string? Label);

    internal enum Phase { Pool, Elim, Done }

    internal sealed class Status
    {
        public Phase Phase { get; set; } = Phase.Pool;
        public List<int> Winners { get; set; } = [];
        public List<int> Losers { get; set; } = [];
        public int? Champion { get; set; }
        public List<Eliminated> Eliminated { get; } = [];
        public required int[] PoolPoints { get; init; }
        public int Round { get; set; }
        public List<int> Seeds { get; set; } = [];
    }

    public static List<int> PoolSizes(int carCount) => BalancedSizes(carCount, 8);

    public static List<Heat> InitialHeats(int carCount, int lanes, Mulberry32 rng)
    {
        var shuffled = Shuffle(Enumerable.Range(0, carCount), rng);
        var pools = new List<List<int>>();
        var taken = 0;
        foreach (var size in PoolSizes(carCount))
        {
            pools.Add(shuffled.Skip(taken).Take(size).ToList());
            taken += size;
        }

        var perPool = pools.Select((cars, p) => RoundRobin.Generate(cars.Count, lanes, 1).Select(heat => heat with
        {
            Cars = heat.Cars.Select(c => c is int idx ? (int?)cars[idx] : null).ToArray(),
            Stage = HeatStage.Pool,
            Pool = p,
            Round = 0,
            Label = $"Pool {PoolNames[p]}",
        }).ToList()).ToList();

        // Interleave pools so the same cars aren't running back to back
        var longest = perPool.Select(p => p.Count).DefaultIfEmpty(0).Max();
        return Enumerable.Range(0, longest)
            .SelectMany(i => perPool.Where(p => i < p.Count).Select(p => p[i]))
            .ToList();
    }

    /// <summary>Replays every completed heat to find who is still alive in each bracket.</summary>
    internal static Status GetStatus(FormatOptions options, IReadOnlyList<Heat> heats, int carCount)
    {
        var isDouble = options.Elimination == Elimination.Double;
        var poolHeats = heats.Where(h => h.Stage == HeatStage.Pool).ToList();
        var poolPoints = PointsByCar(poolHeats, carCount);
        var status = new Status { PoolPoints = poolPoints };
        if (poolHeats.Count == 0 || !poolHeats.All(IsHeatComplete)) return status;

        List<int> BySeed(IEnumerable<int> cars) => cars.OrderByDescending(c => poolPoints[c]).ThenBy(c => c).ToList();

        // Seeding: top half of every pool, ranked by pool points
        var qualifiers = new List<int>();
        var nonQualifiers = new List<int>();
        foreach (var p in poolHeats.Select(h => h.Pool).Distinct())
        {
            var members = BySeed(poolHeats.Where(h => h.Pool == p)
                .SelectMany(h => h.Cars)
                .OfType<int>()
                .Where(c => c < carCount)
                .Distinct());
            var cut = (members.Count + 1) / 2;
            qualifiers.AddRange(members.Take(cut));
            nonQualifiers.AddRange(members.Skip(cut));
        }

        status.Seeds = BySeed(qualifiers);
        var winners = status.Seeds.ToList();
        var losers = new List<int>();

        if (isDouble && options.NonQualifiers == NonQualifiers.Losers)
        {
            losers = BySeed(nonQualifiers);
        }
        else
        {
            foreach (var car in Enumerable.Reverse(BySeed(nonQualifiers)))
            {
                status.Eliminated.Add(new Eliminated(car, 0, 0, OutIn.Pool, null));
            }
        }

        var elimHeats = heats.Where(h => h.Stage == HeatStage.Elim).ToList();
        var lastRound = elimHeats.Select(h => h.Round).DefaultIfEmpty(0).Max();
        status.Phase = Phase.Elim;

        for (var r = 1; r <= lastRound; r++)
        {
            var roundHeats = elimHeats.Where(h => h.Round == r).ToList();
            status.Round = r;
            if (!roundHeats.All(IsHeatComplete)) break;

            var nextWinners = new List<int>();
            var nextLosers = new List<int>();
            var knockedOut = new List<Eliminated>();
            foreach (var heat in roundHeats)
            {
                var finishers = HeatFinishers(heat);
                var advance = heat.Advance ?? (finishers.Count + 1) / 2;
                foreach (var f in finishers)
                {
                    var goesOn = f.Place <= advance;
                    switch (heat.Bracket)
                    {
                        case Bracket.Winners:
                            if (goesOn) nextWinners.Add(f.Car);
                            else if (isDouble) nextLosers.Add(f.Car);
                            else knockedOut.Add(new Eliminated(f.Car, r, f.Place, OutIn.Winners, heat.Label));
                            break;
                        case Bracket.Losers:
                            if (goesOn) nextLosers.Add(f.Car);
                            else knockedOut.Add(new Eliminated(f.Car, r, f.Place, OutIn.Losers, heat.Label));
                            break;
                        case Bracket.GrandFinal:
                            if (f.Place == 1) status.Champion = f.Car;
                            else knockedOut.Add(new Eliminated(f.Car, r, f.Place, OutIn.GrandFinal, heat.Label));
                            break;
                    }
                }
            }

            // Cars that sat out this round (byes) carry over
            var raced = roundHeats.SelectMany(h => h.Cars).OfType<int>().ToHashSet();
            winners = [.. winners.Where(c => !raced.Contains(c)), .. nextWinners];
            losers = [.. losers.Where(c => !raced.Contains(c)), .. nextLosers];
            status.Eliminated.AddRange(knockedOut.OrderByDescending(e => e.Place));
        }

        status.Winners = BySeed(winners);
        status.Losers = BySeed(losers);
        if (status.Champion is null && status.Winners.Count == 1 && status.Losers.Count == 0 && heats.All(IsHeatComplete))
        {
            status.Champion = status.Winners[0];
        }
        if (status.Champion is not null) status.Phase = Phase.Done;
        return status;
    }

    private static List<Heat> MakeHeats(List<int> cars, Bracket bracket, int round, Func<int, int> advance,
        int[][] usage, int lanes, string label, Mulberry32 rng) =>
        SnakeGroups(cars, lanes).Select(group => new Heat
        {
            Cars = AssignLanes(group, usage, lanes, rng),
            Stage = HeatStage.Elim,
            Bracket = bracket,
            Round = round,
            Advance = advance(group.Count),
            Label = label,
        }).ToList();

    public static List<Heat> NextHeats(FormatOptions options, IReadOnlyList<Heat> heats, int carCount, int lanes, Mulberry32 rng)
    {
        if (heats.Count == 0) return InitialHeats(carCount, lanes, rng);
        if (!heats.All(IsHeatComplete)) return [];
        var status = GetStatus(options, heats, carCount);
        if (status.Phase == Phase.Done) return [];

        var isDouble = options.Elimination == Elimination.Double;
        var round = status.Round + 1;
        var usage = LaneUsage(heats, carCount, lanes);
        static int Half(int size) => (size + 1) / 2;
        static int One(int _) => 1;
        var winners = status.Winners;
        var losers = status.Losers;

        if (!isDouble)
        {
            if (winners.Count <= 1) return [];
            // The last heat of a single-elimination bracket is the final: one winner
            if (winners.Count <= lanes) return MakeHeats(winners, Bracket.Winners, round, One, usage, lanes, "Final", rng);
            return MakeHeats(winners, Bracket.Winners, round, Half, usage, lanes, $"Round {round}", rng);
        }

        // Double elimination: both brackets race each round until each has one car, then a grand final.
        if (winners.Count == 1 && losers.Count <= 1)
        {
            if (losers.Count == 0) return [];
            return MakeHeats([winners[0], losers[0]], Bracket.GrandFinal, round, One, usage, lanes, "Grand Final", rng);
        }

        var next = new List<Heat>();
        if (losers.Count > 1)
        {
            var finalLosers = winners.Count == 1 && losers.Count <= lanes;
            next.AddRange(MakeHeats(losers, Bracket.Losers, round, finalLosers ? One : Half, usage, lanes,
                finalLosers ? "Losers Final" : $"Losers R{round}", rng));
        }
        if (winners.Count > 1)
        {
            var finalWinners = winners.Count <= lanes;
            next.AddRange(MakeHeats(winners, Bracket.Winners, round, finalWinners ? One : Half, usage, lanes,
                finalWinners ? "Winners Final" : $"Winners R{round}", rng));
        }
        return next;
    }

    public static List<OrderEntry> Order(FormatOptions options, IReadOnlyList<Heat> heats, int carCount)
    {
        var status = GetStatus(options, heats, carCount);
        if (status.Phase == Phase.Pool)
        {
            return Enumerable.Range(0, carCount)
                .OrderByDescending(c => status.PoolPoints[c]).ThenBy(c => c)
                .Select(c => new OrderEntry(c, $"Pool · {status.PoolPoints[c]} pts"))
                .ToList();
        }

        var top = new List<OrderEntry>();
        if (status.Champion is int champion) top.Add(new OrderEntry(champion, "Won the bracket"));
        top.AddRange(status.Winners.Where(c => c != status.Champion).Select(c => new OrderEntry(c, "Winners bracket")));
        top.AddRange(status.Losers.Where(c => c != status.Champion).Select(c => new OrderEntry(c, "Losers bracket")));

        var outOrder = Enumerable.Reverse(status.Eliminated).Select(e => new OrderEntry(e.Car,
            e.Bracket == OutIn.Pool ? "Out in pools"
            : e.Label!.Contains("Final") ? $"{Ordinal(e.Place)} in {e.Label}"
            : $"Out in {e.Label}"));
        return [.. top, .. outOrder];
    }
}
