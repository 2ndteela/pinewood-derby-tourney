using System.Collections.Concurrent;

namespace Derby.Engine;

/// <summary>
/// Round robin built from rotation charts. In one round with lane offsets O, heat h puts
/// car (h + O[lane]) mod N in each lane, so every car runs exactly once per lane.
/// Car c meets c + d for every pairwise offset difference d, so rounds are picked
/// greedily to cover differences not seen yet, until every car has met every other car.
/// </summary>
public static class RoundRobin
{
    private static readonly ConcurrentDictionary<(int, int), IReadOnlyList<int[]>> PlanCache = new();

    private static void Combinations(IReadOnlyList<int> values, int k, int start, List<int> prefix, List<int[]> output)
    {
        if (prefix.Count == k)
        {
            output.Add([.. prefix]);
            return;
        }
        for (var i = start; i < values.Count; i++)
        {
            prefix.Add(values[i]);
            Combinations(values, k, i + 1, prefix, output);
            prefix.RemoveAt(prefix.Count - 1);
        }
    }

    private static HashSet<int> Differences(int[] offsets, int n)
    {
        var diffs = new HashSet<int>();
        foreach (var a in offsets)
        {
            foreach (var b in offsets)
            {
                if (a != b) diffs.Add(((a - b) % n + n) % n);
            }
        }
        return diffs;
    }

    /// <summary>Smallest circular gap between offsets: a bigger gap means a car waits longer between its heats.</summary>
    private static int MinGap(int[] offsets, int n)
    {
        var sorted = offsets.Order().ToArray();
        var gap = n;
        for (var i = 0; i < sorted.Length; i++)
        {
            var next = i == sorted.Length - 1 ? sorted[0] + n : sorted[i + 1];
            gap = Math.Min(gap, next - sorted[i]);
        }
        return gap;
    }

    /// <summary>Offset sets for every round needed for full coverage.</summary>
    public static IReadOnlyList<int[]> Plan(int carCount, int lanes) =>
        PlanCache.GetOrAdd((carCount, lanes), key => BuildPlan(key.Item1, key.Item2));

    private static IReadOnlyList<int[]> BuildPlan(int carCount, int lanes)
    {
        var n = Math.Max(carCount, lanes);
        var rests = new List<int[]>();
        Combinations(Enumerable.Range(1, n - 1).ToList(), lanes - 1, 0, [], rests);
        var candidates = rests
            .Select(rest => (int[])[0, .. rest])
            .Select(offsets => (offsets, diffs: Differences(offsets, n), gap: MinGap(offsets, n)))
            .ToList();

        var covered = new HashSet<int>();
        var plan = new List<int[]>();
        while (covered.Count < n - 1 && plan.Count < n)
        {
            (int[] offsets, HashSet<int> diffs, int gap)? best = null;
            var bestScore = -1;
            foreach (var c in candidates)
            {
                var gain = c.diffs.Count(d => !covered.Contains(d));
                var score = gain * 1000 + c.gap;
                if (gain > 0 && score > bestScore)
                {
                    best = c;
                    bestScore = score;
                }
            }
            if (best is null) break;
            covered.UnionWith(best.Value.diffs);
            plan.Add(best.Value.offsets);
        }

        // With fewer cars than lanes, one round already puts everyone together.
        if (plan.Count == 0) plan.Add(Enumerable.Range(0, lanes).ToArray());
        return plan;
    }

    public static int MaxRounds(int carCount, int lanes) => carCount < 2 ? 1 : Plan(carCount, lanes).Count;

    public static List<Heat> Generate(int carCount, int lanes, int rounds)
    {
        if (carCount < 1) return [];
        var n = Math.Max(carCount, lanes);
        var plan = Plan(carCount, lanes).Take(Math.Max(1, rounds)).ToList();
        return plan.SelectMany((offsets, r) => Enumerable.Range(0, n)
                .Select(h => new Heat
                {
                    Cars = offsets.Select(o => (h + o) % n).Select(c => c < carCount ? (int?)c : null).ToArray(),
                    Stage = HeatStage.RoundRobin,
                    Round = r + 1,
                    Label = $"Round {r + 1}",
                })
                .Where(heat => heat.Cars.Any(c => c is not null)))
            .ToList();
    }

    /// <summary>How many distinct opponents each car meets with this many rounds (the same for every car).</summary>
    public static int Coverage(int carCount, int lanes, int rounds)
    {
        if (carCount < 2) return 0;
        var n = Math.Max(carCount, lanes);
        var covered = new HashSet<int>();
        foreach (var offsets in Plan(carCount, lanes).Take(rounds)) covered.UnionWith(Differences(offsets, n));
        return Math.Min(covered.Count, carCount - 1);
    }
}
