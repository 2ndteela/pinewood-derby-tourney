using static Derby.Engine.Common;

namespace Derby.Engine;

/// <summary>
/// Round 1 is drawn at random; later rounds race cars with similar records against each other.
/// Top cut: Swiss rounds until the leader is clinched, then a lane-rotation final.
/// Strike-out: finishing in the bottom half of a heat is a strike; the last car left wins.
/// </summary>
public static class SwissFormat
{
    internal sealed record Status(
        List<Heat> SwissHeats,
        List<Heat> FinalHeats,
        int Rounds,
        int[] Points,
        int[] Strikes,
        int?[] OutRound,
        List<int> Active);

    public static int MaxRounds(int carCount) => (int)Math.Ceiling(Math.Log2(Math.Max(2, carCount))) + 2;

    /// <summary>Bottom half of a heat earns a strike: 3rd/4th of 4, 3rd of 3, 2nd of 2.</summary>
    private static IEnumerable<int> StrikesFromHeat(Heat heat)
    {
        var finishers = HeatFinishers(heat);
        var safe = (finishers.Count + 1) / 2;
        return finishers.Where(f => f.Place > safe).Select(f => f.Car);
    }

    internal static Status GetStatus(FormatOptions options, IReadOnlyList<Heat> heats, int carCount)
    {
        var swissHeats = heats.Where(h => h.Stage == HeatStage.Swiss).ToList();
        var finalHeats = heats.Where(h => h.Stage == HeatStage.Final).ToList();
        var rounds = swissHeats.Select(h => h.Round).DefaultIfEmpty(0).Max();
        var points = PointsByCar(swissHeats, carCount);
        var strikes = new int[carCount];
        var outRound = new int?[carCount];
        var maxStrikes = options.Strikes > 0 ? options.Strikes : 2;

        for (var r = 1; r <= rounds; r++)
        {
            foreach (var heat in swissHeats.Where(h => h.Round == r && IsHeatComplete(h)))
            {
                foreach (var car in StrikesFromHeat(heat))
                {
                    strikes[car]++;
                    if (strikes[car] >= maxStrikes && outRound[car] is null) outRound[car] = r;
                }
            }
        }

        var active = Enumerable.Range(0, carCount).Where(c => outRound[c] is null).ToList();
        return new Status(swissHeats, finalHeats, rounds, points, strikes, outRound, active);
    }

    /// <summary>Group cars of similar standing, avoiding rematches where a close alternative exists.</summary>
    private static List<List<int>> PairRound(List<int> orderedCars, int[][] met, int lanes)
    {
        var pool = orderedCars.ToList();
        return BalancedSizes(pool.Count, lanes).Select(size =>
        {
            var group = new List<int> { pool[0] };
            pool.RemoveAt(0);
            while (group.Count < size)
            {
                var window = Math.Min(6, pool.Count);
                var bestIdx = 0;
                var bestCost = int.MaxValue;
                for (var idx = 0; idx < window; idx++)
                {
                    var car = pool[idx];
                    var rematches = group.Sum(g => car < met.Length ? met[car][g] : 0);
                    var cost = rematches * 10 + idx;
                    if (cost < bestCost)
                    {
                        bestCost = cost;
                        bestIdx = idx;
                    }
                }
                group.Add(pool[bestIdx]);
                pool.RemoveAt(bestIdx);
            }
            return group;
        }).ToList();
    }

    private static List<Heat> BuildRound(IReadOnlyList<int> cars, Status status, IReadOnlyList<Heat> heats,
        int carCount, int lanes, Mulberry32 rng)
    {
        var round = status.Rounds + 1;
        var shuffled = Shuffle(cars, rng);
        var ordered = round == 1 ? shuffled : shuffled.OrderByDescending(c => status.Points[c]).ToList(); // stable
        var met = OpponentCounts(heats, carCount);
        var usage = LaneUsage(heats, carCount, lanes);
        return PairRound(ordered, met, lanes).Select(group => new Heat
        {
            Cars = AssignLanes(group, usage, lanes, rng),
            Stage = HeatStage.Swiss,
            Round = round,
            Label = $"Swiss R{round}",
        }).ToList();
    }

    private static List<int> StandingsOrder(Status status) =>
        Enumerable.Range(0, status.Points.Length).OrderByDescending(c => status.Points[c]).ThenBy(c => c).ToList();

    private static bool TopCutDone(Status status, int carCount, int lanes)
    {
        if (status.Rounds == 0) return false;
        var order = StandingsOrder(status);
        var remaining = MaxRounds(carCount) - status.Rounds;
        if (remaining <= 0) return true;
        if (carCount < 2) return true;
        // Most points a car can gain on another in one heat: 1st vs last.
        var maxSwing = lanes - 1;
        var lead = status.Points[order[0]] - status.Points[order[1]];
        return lead > remaining * maxSwing;
    }

    public static List<Heat> NextHeats(FormatOptions options, IReadOnlyList<Heat> heats, int carCount, int lanes, Mulberry32 rng)
    {
        if (!heats.All(IsHeatComplete)) return [];
        var status = GetStatus(options, heats, carCount);

        if (options.Mode == SwissMode.StrikeOut)
        {
            if (status.Rounds > 0 && status.Active.Count <= 1) return [];
            return BuildRound(status.Active, status, heats, carCount, lanes, rng);
        }

        if (status.FinalHeats.Count > 0) return [];
        if (!TopCutDone(status, carCount, lanes))
        {
            return BuildRound(Enumerable.Range(0, carCount).ToList(), status, heats, carCount, lanes, rng);
        }
        var finalists = StandingsOrder(status).Take(Math.Min(lanes, carCount)).ToList();
        return LaneRotationHeats(finalists, lanes, HeatStage.Final, status.Rounds + 1, "Top Cut Final");
    }

    public static List<OrderEntry> Order(FormatOptions options, IReadOnlyList<Heat> heats, int carCount)
    {
        var status = GetStatus(options, heats, carCount);

        if (options.Mode == SwissMode.StrikeOut)
        {
            var done = status.Rounds > 0 && status.Active.Count <= 1 && heats.All(IsHeatComplete);
            return Enumerable.Range(0, carCount)
                .OrderByDescending(c => status.OutRound[c] ?? int.MaxValue)
                .ThenByDescending(c => status.Points[c])
                .ThenBy(c => c)
                .Select(c => new OrderEntry(c, status.OutRound[c] is int r
                    ? $"Out in R{r}"
                    : done ? "Last car standing" : $"{status.Strikes[c]} strike{(status.Strikes[c] == 1 ? "" : "s")}"))
                .ToList();
        }

        var finalPoints = PointsByCar(status.FinalHeats, carCount);
        var finalists = status.FinalHeats.SelectMany(h => h.Cars).OfType<int>().ToHashSet();
        var finalDone = status.FinalHeats.Count > 0 && status.FinalHeats.All(IsHeatComplete);
        return Enumerable.Range(0, carCount)
            .OrderByDescending(c => finalists.Contains(c))
            .ThenByDescending(c => finalPoints[c])
            .ThenByDescending(c => status.Points[c])
            .ThenBy(c => c)
            .Select((c, pos) => new OrderEntry(c, finalists.Contains(c)
                ? finalDone ? $"{Ordinal(pos + 1)} in final · {finalPoints[c]} pts" : $"Finalist · {finalPoints[c]} pts"
                : $"{status.Points[c]} Swiss pts"))
            .ToList();
    }
}
