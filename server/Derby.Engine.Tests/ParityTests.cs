using System.Text.Json;
using System.Text.Json.Nodes;
using Derby.Engine;

namespace Derby.Engine.Tests;

/// <summary>
/// Replays every race in Fixtures/*.json (recorded from the original JS engine by
/// Oracle/generate-fixtures.mjs) and checks the C# engine draws the same heats and standings.
/// </summary>
public class ParityTests
{
    private static readonly string[] Suites = ["roundRobin", "bracket", "swissTopCut", "swissStrikeOut"];

    private static JsonArray LoadSuite(string suite) =>
        JsonNode.Parse(File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "Fixtures", $"{suite}.json")))!.AsArray();

    public static TheoryData<string, int, string> Cases()
    {
        var data = new TheoryData<string, int, string>();
        foreach (var suite in Suites)
        {
            var cases = LoadSuite(suite);
            for (var i = 0; i < cases.Count; i++)
            {
                var c = cases[i]!;
                var t = c["tournament"]!;
                var detail = $"{t["elimination"]}/{t["nonQualifiers"]}/{t["mode"]}/strikes={t["strikes"]}/rounds={t["rounds"]?.ToString() ?? "all"}";
                data.Add(suite, i, $"{c["carCount"]} cars, {c["lanes"]} lanes, seed {c["seed"]}, {detail}");
            }
        }
        return data;
    }

    [Theory]
    [MemberData(nameof(Cases))]
    public void MatchesJsEngine(string suite, int index, string description)
    {
        var fixture = LoadSuite(suite)[index]!;
        var carCount = fixture["carCount"]!.GetValue<int>();
        var lanes = fixture["lanes"]!.GetValue<int>();
        var seed = fixture["seed"]!.GetValue<uint>();
        var speeds = fixture["speeds"]!.AsArray().Select(s => s!.GetValue<double>()).ToArray();
        var spec = new TournamentSpec(ParseFormat(fixture["tournament"]!), ParseOptions(fixture["tournament"]!), carCount, lanes);

        var heats = Simulate(spec, seed, speeds);

        var expectedHeats = fixture["heats"]!.AsArray();
        for (var i = 0; i < Math.Min(heats.Count, expectedHeats.Count); i++)
        {
            Assert.True(JsonNode.DeepEquals(expectedHeats[i], ToJson(heats[i])),
                $"{description}: heat {i + 1} differs.\nJS: {expectedHeats[i]!.ToJsonString()}\nC#: {ToJson(heats[i]).ToJsonString()}");
        }
        Assert.Equal(expectedHeats.Count, heats.Count);

        var isExhibition = Enumerable.Range(0, carCount).Select(c => c % 5 == 4).ToList();
        var standings = TournamentEngine.Standings(spec, heats, isExhibition);
        var actualStandings = new JsonArray(standings.Select(s => (JsonNode)new JsonObject
        {
            ["car"] = s.Car,
            ["place"] = s.Place,
            ["overall"] = s.Overall,
            ["note"] = s.Note,
            ["heatsRun"] = s.HeatsRun,
            ["total"] = s.TotalPoints,
        }).ToArray());
        Assert.True(JsonNode.DeepEquals(fixture["standings"], actualStandings),
            $"{description}: standings differ.\nJS: {fixture["standings"]!.ToJsonString()}\nC#: {actualStandings.ToJsonString()}");
    }

    /// <summary>Same loop as the oracle: run heats in order, draw the next round when all are done.</summary>
    private static List<Heat> Simulate(TournamentSpec spec, uint seed, double[] speeds)
    {
        var heats = TournamentEngine.GenerateInitialHeats(spec, seed)!.ToList();
        for (var guard = 0; guard < 2000; guard++)
        {
            var next = heats.FindIndex(h => !TournamentEngine.IsHeatComplete(h));
            if (next >= 0)
            {
                heats[next] = Run(heats[next], speeds);
                continue;
            }
            var more = TournamentEngine.GenerateNextHeats(spec, heats, seed);
            if (more.Count == 0) break;
            heats.AddRange(more);
        }
        return heats;
    }

    private static Heat Run(Heat heat, double[] speeds)
    {
        var places = new int?[heat.Lanes];
        var order = heat.Cars
            .Select((car, lane) => (car, lane))
            .Where(f => f.car is not null)
            .OrderByDescending(f => speeds[f.car!.Value])
            .ThenBy(f => f.lane)
            .ToList();
        for (var i = 0; i < order.Count; i++) places[order[i].lane] = i + 1;
        return heat with { Places = places };
    }

    private static JsonObject ToJson(Heat heat) => new()
    {
        ["cars"] = new JsonArray(heat.Cars.Select(c => c is int v ? JsonValue.Create(v) : null).ToArray<JsonNode?>()),
        ["results"] = new JsonArray(Enumerable.Range(0, heat.Lanes)
            .Select(l => (JsonNode)(heat.PlaceAt(l) is int p ? TournamentEngine.PointsFor(p, heat.Lanes) : 0)).ToArray()),
        ["stage"] = heat.Stage switch
        {
            HeatStage.RoundRobin => "roundRobin",
            HeatStage.Pool => "pool",
            HeatStage.Elim => "elim",
            HeatStage.Swiss => "swiss",
            HeatStage.Final => "final",
            _ => "custom",
        },
        ["round"] = heat.Round,
        ["label"] = heat.Label,
        ["bracket"] = heat.Bracket switch
        {
            Bracket.Winners => "W",
            Bracket.Losers => "L",
            Bracket.GrandFinal => "GF",
            _ => null,
        },
        ["pool"] = heat.Pool,
        ["advance"] = heat.Advance,
    };

    private static Format ParseFormat(JsonNode t) => t["type"]!.GetValue<string>() switch
    {
        "roundRobin" => Format.RoundRobin,
        "bracket" => Format.Bracket,
        "swiss" => Format.Swiss,
        _ => Format.Custom,
    };

    private static FormatOptions ParseOptions(JsonNode t) => new()
    {
        Rounds = t["rounds"]?.GetValue<int>(),
        Elimination = t["elimination"]!.GetValue<string>() == "double" ? Elimination.Double : Elimination.Single,
        NonQualifiers = t["nonQualifiers"]!.GetValue<string>() == "losers" ? NonQualifiers.Losers : NonQualifiers.Out,
        Mode = t["mode"]!.GetValue<string>() == "strikeOut" ? SwissMode.StrikeOut : SwissMode.TopCut,
        Strikes = t["strikes"]!.GetValue<int>(),
    };
}
