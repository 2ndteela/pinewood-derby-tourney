namespace Derby.Engine;

/// <summary>
/// Small seeded PRNG. Bit-for-bit the same as the common JS mulberry32, so the engine's draws
/// can be checked against the original JS engine.
/// </summary>
public sealed class Mulberry32(uint state)
{
    private uint _state = state;

    /// <summary>
    /// A fresh generator for one engine call. Mixing in the number of heats already drawn means
    /// every call is a pure function of (seed, heats so far): no generator state has to be stored.
    /// </summary>
    public static Mulberry32 ForCall(uint seed, int heatsSoFar) =>
        new(seed ^ unchecked((uint)(heatsSoFar + 1) * 0x9E3779B1u));

    public double NextDouble()
    {
        unchecked
        {
            _state += 0x6D2B79F5u;
            var t = _state;
            t = (t ^ (t >> 15)) * (t | 1u);
            t ^= t + (t ^ (t >> 7)) * (t | 61u);
            return (t ^ (t >> 14)) / 4294967296.0;
        }
    }
}
