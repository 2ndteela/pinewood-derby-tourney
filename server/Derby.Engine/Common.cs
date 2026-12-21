namespace Derby.Engine;

internal sealed record Finisher(int Car, int Lane, int Points, int Place);

/// <summary>Shared helpers for heat generation. Points: 1st = lane count, each place after scores one less.</summary>
internal static class Common
{
    public static List<T> Shuffle<T>(IEnumerable<T> list, Mulberry32 rng)
    {
        var copy = list.ToList();
        for (var i = copy.Count - 1; i > 0; i--)
        {
            var j = (int)Math.Floor(rng.NextDouble() * (i + 1));
            (copy[i], copy[j]) = (copy[j], copy[i]);
        }
        return copy;
    }

    public static int PointsFor(int place, int lanes) => Math.Max(0, lanes + 1 - place);

    public static bool IsHeatComplete(Heat heat)
    {
        for (var lane = 0; lane < heat.Cars.Count; lane++)
        {
            if (heat.Cars[lane] is not null && heat.PlaceAt(lane) is null) return false;
        }
        return true;
    }

    /// <summary>Occupied lanes, best finish first. Unrun lanes score 0 and sort last.</summary>
    public static List<Finisher> HeatFinishers(Heat heat) =>
        heat.Cars
            .Select((car, lane) => (car, lane, points: heat.PlaceAt(lane) is int p ? PointsFor(p, heat.Lanes) : 0))
            .Where(f => f.car is not null)
            .OrderByDescending(f => f.points) // stable: ties keep lane order
            .Select((f, idx) => new Finisher(f.car!.Value, f.lane, f.points, idx + 1))
            .ToList();

    public static int[] PointsByCar(IEnumerable<Heat> heats, int carCount)
    {
        var points = new int[carCount];
        foreach (var heat in heats)
        {
            foreach (var f in HeatFinishers(heat))
            {
                if (f.Car < carCount) points[f.Car] += f.Points;
            }
        }
        return points;
    }

    public static int[][] LaneUsage(IEnumerable<Heat> heats, int carCount, int lanes)
    {
        var usage = Enumerable.Range(0, carCount).Select(_ => new int[lanes]).ToArray();
        foreach (var heat in heats)
        {
            for (var lane = 0; lane < heat.Cars.Count; lane++)
            {
                if (heat.Cars[lane] is int car && car >= 0 && car < carCount && lane < lanes) usage[car][lane]++;
            }
        }
        return usage;
    }

    public static int[][] OpponentCounts(IEnumerable<Heat> heats, int carCount)
    {
        var met = Enumerable.Range(0, carCount).Select(_ => new int[carCount]).ToArray();
        foreach (var heat in heats)
        {
            var cars = heat.Cars.OfType<int>().Where(c => c < carCount).ToList();
            foreach (var a in cars)
            {
                foreach (var b in cars)
                {
                    if (a != b) met[a][b]++;
                }
            }
        }
        return met;
    }

    /// <summary>Split count cars into as few heats as possible, as evenly as possible: 10 on 4 lanes is [4, 3, 3].</summary>
    public static List<int> BalancedSizes(int count, int lanes)
    {
        if (count <= 0) return [];
        var groups = (count + lanes - 1) / lanes;
        var baseSize = count / groups;
        var extra = count % groups;
        return Enumerable.Range(0, groups).Select(i => baseSize + (i < extra ? 1 : 0)).ToList();
    }

    /// <summary>Seed order is snaked across groups so top seeds don't meet early.</summary>
    public static List<List<int>> SnakeGroups(IReadOnlyList<int> seededCars, int lanes)
    {
        var sizes = BalancedSizes(seededCars.Count, lanes);
        var n = sizes.Count;
        var groups = sizes.Select(_ => new List<int>()).ToList();
        int Snake(int i)
        {
            var c = i % (2 * n);
            return c < n ? c : 2 * n - 1 - c;
        }

        var next = 0;
        foreach (var car in seededCars)
        {
            var g = Snake(next++);
            while (groups[g].Count >= sizes[g]) g = Snake(next++);
            groups[g].Add(car);
        }
        return groups;
    }

    private static void LanePermutations(int lanes, int k, List<int> prefix, List<int[]> output)
    {
        if (prefix.Count == k)
        {
            output.Add([.. prefix]);
            return;
        }
        for (var lane = 0; lane < lanes; lane++)
        {
            if (prefix.Contains(lane)) continue;
            prefix.Add(lane);
            LanePermutations(lanes, k, prefix, output);
            prefix.RemoveAt(prefix.Count - 1);
        }
    }

    /// <summary>Place cars in lanes, favouring the lanes each car has used least. Updates usage.</summary>
    public static int?[] AssignLanes(IReadOnlyList<int> cars, int[][] usage, int lanes, Mulberry32 rng)
    {
        var options = new List<int[]>();
        LanePermutations(lanes, cars.Count, [], options);
        var best = options[0];
        var bestCost = long.MaxValue;
        foreach (var perm in Shuffle(options, rng))
        {
            long cost = 0;
            for (var i = 0; i < perm.Length; i++)
            {
                var used = cars[i] < usage.Length ? usage[cars[i]][perm[i]] : 0;
                cost += (long)used * used;
            }
            if (cost < bestCost)
            {
                bestCost = cost;
                best = perm;
            }
        }

        var laneCars = new int?[lanes];
        for (var i = 0; i < best.Length; i++)
        {
            laneCars[best[i]] = cars[i];
            // Count this heat so later heats in the same round see it
            if (cars[i] < usage.Length) usage[cars[i]][best[i]]++;
        }
        return laneCars;
    }

    /// <summary>Every listed car (up to the lane count) runs once in every lane.</summary>
    public static List<Heat> LaneRotationHeats(IReadOnlyList<int> cars, int lanes, HeatStage stage, int round, string label)
    {
        var padded = cars.Select(c => (int?)c).Concat(Enumerable.Repeat<int?>(null, Math.Max(0, lanes - cars.Count))).ToList();
        return Enumerable.Range(0, lanes).Select(h => new Heat
        {
            Cars = Enumerable.Range(0, lanes).Select(l => padded[(l + h) % lanes]).ToArray(),
            Stage = stage,
            Round = round,
            Label = label,
        }).ToList();
    }

    public static string Ordinal(int n)
    {
        var mod100 = n % 100;
        if (mod100 is >= 11 and <= 13) return $"{n}th";
        return (n % 10) switch
        {
            1 => $"{n}st",
            2 => $"{n}nd",
            3 => $"{n}rd",
            _ => $"{n}th",
        };
    }
}
