using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace Derby.Api.Data;

public class DerbyDbContext(DbContextOptions<DerbyDbContext> options) : DbContext(options)
{
    public DbSet<Event> Events => Set<Event>();
    public DbSet<Competitor> Competitors => Set<Competitor>();
    public DbSet<Heat> Heats => Set<Heat>();
    public DbSet<HeatCompetitorsRelation> HeatCompetitorsRelation => Set<HeatCompetitorsRelation>();

    protected override void ConfigureConventions(ModelConfigurationBuilder builder)
    {
        // Enums as camelCase strings, e.g. "roundRobin", so the database reads clearly in the sqlite CLI.
        builder.Properties<Engine.Format>().HaveConversion<CamelCaseEnumConverter<Engine.Format>>();
        builder.Properties<Engine.HeatStage>().HaveConversion<CamelCaseEnumConverter<Engine.HeatStage>>();
        builder.Properties<Engine.Bracket>().HaveConversion<CamelCaseEnumConverter<Engine.Bracket>>();
        builder.Properties<EventStatus>().HaveConversion<CamelCaseEnumConverter<EventStatus>>();
    }

    protected override void OnModelCreating(ModelBuilder model)
    {
        model.Entity<Event>(e =>
        {
            e.ToTable("Events");
            e.Property(x => x.Name).IsRequired();
        });

        model.Entity<Competitor>(e =>
        {
            e.ToTable("Competitors");
            e.HasIndex(x => new { x.EventId, x.CarNumber }).IsUnique();
            e.HasOne(x => x.Event).WithMany(x => x.Competitors).HasForeignKey(x => x.EventId).OnDelete(DeleteBehavior.Cascade);
        });

        model.Entity<Heat>(e =>
        {
            e.ToTable("Heats");
            e.HasIndex(x => new { x.EventId, x.Sequence }).IsUnique();
            e.HasOne(x => x.Event).WithMany(x => x.Heats).HasForeignKey(x => x.EventId).OnDelete(DeleteBehavior.Cascade);
        });

        model.Entity<HeatCompetitorsRelation>(e =>
        {
            e.ToTable("HeatCompetitorsRelation");
            e.HasIndex(x => new { x.HeatId, x.Lane }).IsUnique();
            e.HasIndex(x => new { x.HeatId, x.CompetitorId }).IsUnique();
            e.HasOne(x => x.Heat).WithMany(x => x.Lanes).HasForeignKey(x => x.HeatId).OnDelete(DeleteBehavior.Cascade);
            // A car that has raced can't be deleted out from under its results
            e.HasOne(x => x.Competitor).WithMany().HasForeignKey(x => x.CompetitorId).OnDelete(DeleteBehavior.Restrict);
        });

        // camelCase column names to match docs/architecture.md
        foreach (var entity in model.Model.GetEntityTypes())
        {
            foreach (var property in entity.GetProperties())
            {
                property.SetColumnName(JsonNamingPolicy.CamelCase.ConvertName(property.Name));
            }
        }
    }
}

public class CamelCaseEnumConverter<TEnum>() : ValueConverter<TEnum, string>(
    v => JsonNamingPolicy.CamelCase.ConvertName(v.ToString()),
    v => Enum.Parse<TEnum>(v, true))
    where TEnum : struct, Enum;
