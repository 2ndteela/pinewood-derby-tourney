using Derby.Engine;

namespace Derby.Api.Data;

// Mirrors docs/architecture.md. Enums are stored as camelCase strings (see DerbyDbContext).

public enum EventStatus { Setup, Running, Done }

public class Event
{
    public int Id { get; set; }
    public required string Name { get; set; }

    /// <summary>Calendar day of the race; stored as TEXT yyyy-MM-dd.</summary>
    public DateOnly Date { get; set; }

    public Format Format { get; set; } = Format.Custom;

    /// <summary>JSON; keys depend on Format. See "Format options" in docs/architecture.md.</summary>
    public string FormatOptions { get; set; } = "{}";

    /// <summary>Seeds every random draw so the event can be replayed exactly.</summary>
    public int RngSeed { get; set; }

    public int LaneCount { get; set; } = 4;
    public EventStatus Status { get; set; } = EventStatus.Setup;

    public List<Heat> Heats { get; set; } = [];
    public List<Competitor> Competitors { get; set; } = [];
}

public class Competitor
{
    public int Id { get; set; }
    public int EventId { get; set; }
    public Event? Event { get; set; }

    /// <summary>Racer's name.</summary>
    public required string Name { get; set; }

    /// <summary>Car's name, optional.</summary>
    public string? Nickname { get; set; }

    public int CarNumber { get; set; }

    /// <summary>Hex, e.g. #FF0000.</summary>
    public string Color { get; set; } = "#000000";

    public bool IsExhibition { get; set; }
}

public class Heat
{
    public int Id { get; set; }
    public int EventId { get; set; }
    public Event? Event { get; set; }

    /// <summary>Running order within the event, starting at 1.</summary>
    public int Sequence { get; set; }

    public HeatStage Stage { get; set; }
    public int Round { get; set; }
    public Bracket? Bracket { get; set; }
    public int? Pool { get; set; }
    public int? Advance { get; set; }
    public required string Label { get; set; }

    /// <summary>Unix milliseconds. Null until results are entered.</summary>
    public long? CompletedAt { get; set; }

    public List<HeatCompetitorsRelation> Lanes { get; set; } = [];
}

public class HeatCompetitorsRelation
{
    public int Id { get; set; }
    public int HeatId { get; set; }
    public Heat? Heat { get; set; }
    public int CompetitorId { get; set; }
    public Competitor? Competitor { get; set; }

    /// <summary>1-based, 1..Event.LaneCount.</summary>
    public int Lane { get; set; }

    /// <summary>Null until the heat is run.</summary>
    public int? Placement { get; set; }
}
