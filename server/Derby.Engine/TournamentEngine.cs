namespace Derby.Engine;

/// <summary>
/// Entry point. Every method is a pure function of its arguments: the same spec, heats and seed
/// always produce the same heats, so a tournament can be rebuilt from the database at any time.
/// </summary>
public static class TournamentEngine
{
    /// <summary>Bracket and Swiss draw each round from the results of the one before.</summary>
    public static bool IsDynamic(Format format) => format is Format.Bracket or Format.Swiss;

    public static bool IsHeatComplete(Heat heat) => Common.IsHeatComplete(heat);

    public static int PointsFor(int place, int lanes) => Common.PointsFor(place, lanes);

    public static int RoundRobinRounds(FormatOptions options, int carCount, int lanes)
    {
        var max = RoundRobin.MaxRounds(carCount, lanes);
        return Math.Min(max, Math.Max(1, options.Rounds ?? max));
    }

    /// <summary>Heats drawn when the race starts. Null for Custom, whose heats are built by hand.</summary>
    public static IReadOnlyList<Heat>? GenerateInitialHeats(TournamentSpec spec, uint seed)
    {
        var rng = Mulberry32.ForCall(seed, 0);
        return spec.Format switch
        {
            Format.RoundRobin => RoundRobin.Generate(spec.CarCount, spec.Lanes, RoundRobinRounds(spec.Options, spec.CarCount, spec.Lanes)),
            Format.Bracket => BracketFormat.InitialHeats(spec.CarCount, spec.Lanes, rng),
            Format.Swiss => SwissFormat.NextHeats(spec.Options, [], spec.CarCount, spec.Lanes, rng),
            _ => null,
        };
    }

    /// <summary>Heats to append once every existing heat has results. Empty when the tournament is over.</summary>
    public static IReadOnlyList<Heat> GenerateNextHeats(TournamentSpec spec, IReadOnlyList<Heat> heats, uint seed)
    {
        if (!heats.All(Common.IsHeatComplete)) return [];
        var rng = Mulberry32.ForCall(seed, heats.Count);
        return spec.Format switch
        {
            Format.Bracket => BracketFormat.NextHeats(spec.Options, heats, spec.CarCount, spec.Lanes, rng),
            Format.Swiss => SwissFormat.NextHeats(spec.Options, heats, spec.CarCount, spec.Lanes, rng),
            _ => [],
        };
    }

    /// <summary>
    /// Finish order from the format's own rules, best first. Null means rank by total points
    /// (round robin and custom).
    /// </summary>
    public static IReadOnlyList<OrderEntry>? Order(TournamentSpec spec, IReadOnlyList<Heat> heats) => spec.Format switch
    {
        Format.Bracket => BracketFormat.Order(spec.Options, heats, spec.CarCount),
        Format.Swiss => SwissFormat.Order(spec.Options, heats, spec.CarCount),
        _ => null,
    };

    /// <summary>
    /// Final standings. Cars are ranked by the format's order (or total points), then placed:
    /// every competitor first, exhibition cars in the places after.
    /// </summary>
    public static IReadOnlyList<Standing> Standings(TournamentSpec spec, IReadOnlyList<Heat> heats, IReadOnlyList<bool> isExhibition)
    {
        var stats = Enumerable.Range(0, spec.CarCount).Select(car => CarStats(car, heats, spec.Lanes)).ToArray();
        var order = Order(spec, heats)
            ?? Enumerable.Range(0, spec.CarCount)
                .OrderByDescending(c => stats[c].Total).ThenBy(c => c)
                .Select(c => new OrderEntry(c, ""))
                .ToList();

        var ranked = order.Select((entry, idx) => (entry, overall: idx + 1, exhibition: isExhibition[entry.Car])).ToList();
        return ranked.Where(r => !r.exhibition)
            .Concat(ranked.Where(r => r.exhibition))
            .Select((r, idx) => new Standing
            {
                Car = r.entry.Car,
                Place = idx + 1,
                Overall = r.overall,
                IsExhibition = r.exhibition,
                Note = string.IsNullOrEmpty(r.entry.Note) ? null : r.entry.Note,
                HeatsRun = stats[r.entry.Car].HeatsRun,
                TotalPoints = stats[r.entry.Car].Total,
                PlaceCounts = stats[r.entry.Car].PlaceCounts,
            })
            .ToList();
    }

    private sealed record CarTotals(int HeatsRun, int Total, int[] PlaceCounts);

    private static CarTotals CarStats(int car, IReadOnlyList<Heat> heats, int lanes)
    {
        var placeCounts = new int[lanes];
        int heatsRun = 0, total = 0;
        foreach (var heat in heats)
        {
            var lane = heat.Cars.ToList().IndexOf(car);
            if (lane == -1 || !Common.IsHeatComplete(heat) || heat.PlaceAt(lane) is not int place) continue;
            heatsRun++;
            total += Common.PointsFor(place, heat.Lanes);
            if (place >= 1 && place <= lanes) placeCounts[place - 1]++;
        }
        return new CarTotals(heatsRun, total, placeCounts);
    }
}
