namespace Derby.Engine;

public enum Format { RoundRobin, Bracket, Swiss, Custom }

public enum Elimination { Single, Double }

/// <summary>Double elimination only: what happens to cars that miss the cut after pools.</summary>
public enum NonQualifiers { Out, Losers }

public enum SwissMode { TopCut, StrikeOut }

public enum HeatStage { RoundRobin, Pool, Elim, Swiss, Final, Custom }

public enum Bracket { Winners, Losers, GrandFinal }

public sealed record FormatOptions
{
    /// <summary>Round robin: rounds to run. Null means enough for every car to meet every other car.</summary>
    public int? Rounds { get; init; }

    public Elimination Elimination { get; init; } = Elimination.Single;
    public NonQualifiers NonQualifiers { get; init; } = NonQualifiers.Out;
    public SwissMode Mode { get; init; } = SwissMode.TopCut;
    public int Strikes { get; init; } = 2;
}

/// <summary>
/// Cars are referred to by index, 0..CarCount-1. The caller maps indexes to its own IDs
/// (the API orders competitors by ID); ties in the engine break toward the lower index.
/// </summary>
public sealed record TournamentSpec(Format Format, FormatOptions Options, int CarCount, int Lanes);

public sealed record Heat
{
    /// <summary>Car index per lane (lane 0 first); null is an open lane.</summary>
    public required IReadOnlyList<int?> Cars { get; init; }

    /// <summary>Finishing place (1 = first) per lane. Empty until results are entered.</summary>
    public IReadOnlyList<int?> Places { get; init; } = [];

    public required HeatStage Stage { get; init; }
    public required int Round { get; init; }
    public required string Label { get; init; }
    public Bracket? Bracket { get; init; }
    public int? Pool { get; init; }

    /// <summary>Elimination heats: how many finishers move on. Null means the top half.</summary>
    public int? Advance { get; init; }

    public int Lanes => Cars.Count;

    public int? PlaceAt(int lane) => lane < Places.Count ? Places[lane] : null;
}

/// <summary>One car's spot in the finishing order, with the format's explanation of it.</summary>
public sealed record OrderEntry(int Car, string Note);

public sealed record Standing
{
    public required int Car { get; init; }

    /// <summary>Awarded place: competitors first, exhibition cars after.</summary>
    public required int Place { get; init; }

    /// <summary>True finishing position, counting exhibition cars.</summary>
    public required int Overall { get; init; }

    public required bool IsExhibition { get; init; }
    public string? Note { get; init; }
    public required int HeatsRun { get; init; }
    public required int TotalPoints { get; init; }

    /// <summary>Index 0 = number of 1st-place finishes, 1 = 2nd, and so on.</summary>
    public required IReadOnlyList<int> PlaceCounts { get; init; }
}
