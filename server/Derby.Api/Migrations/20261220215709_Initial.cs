using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Derby.Api.Migrations;

/// <inheritdoc />
public partial class _20261220215709_Initial : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "Events",
            columns: table => new
            {
                id = table.Column<int>(type: "INTEGER", nullable: false)
                    .Annotation("Sqlite:Autoincrement", true),
                name = table.Column<string>(type: "TEXT", nullable: false),
                date = table.Column<long>(type: "INTEGER", nullable: false),
                format = table.Column<string>(type: "TEXT", nullable: false),
                formatOptions = table.Column<string>(type: "TEXT", nullable: false),
                rngSeed = table.Column<int>(type: "INTEGER", nullable: false),
                laneCount = table.Column<int>(type: "INTEGER", nullable: false),
                status = table.Column<string>(type: "TEXT", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Events", x => x.id);
            });

        migrationBuilder.CreateTable(
            name: "Competitors",
            columns: table => new
            {
                id = table.Column<int>(type: "INTEGER", nullable: false)
                    .Annotation("Sqlite:Autoincrement", true),
                eventId = table.Column<int>(type: "INTEGER", nullable: false),
                name = table.Column<string>(type: "TEXT", nullable: false),
                nickname = table.Column<string>(type: "TEXT", nullable: true),
                carNumber = table.Column<int>(type: "INTEGER", nullable: false),
                color = table.Column<string>(type: "TEXT", nullable: false),
                isExhibition = table.Column<bool>(type: "INTEGER", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Competitors", x => x.id);
                table.ForeignKey(
                    name: "FK_Competitors_Events_eventId",
                    column: x => x.eventId,
                    principalTable: "Events",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "Heats",
            columns: table => new
            {
                id = table.Column<int>(type: "INTEGER", nullable: false)
                    .Annotation("Sqlite:Autoincrement", true),
                eventId = table.Column<int>(type: "INTEGER", nullable: false),
                sequence = table.Column<int>(type: "INTEGER", nullable: false),
                stage = table.Column<string>(type: "TEXT", nullable: false),
                round = table.Column<int>(type: "INTEGER", nullable: false),
                bracket = table.Column<string>(type: "TEXT", nullable: true),
                pool = table.Column<int>(type: "INTEGER", nullable: true),
                advance = table.Column<int>(type: "INTEGER", nullable: true),
                label = table.Column<string>(type: "TEXT", nullable: false),
                completedAt = table.Column<long>(type: "INTEGER", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Heats", x => x.id);
                table.ForeignKey(
                    name: "FK_Heats_Events_eventId",
                    column: x => x.eventId,
                    principalTable: "Events",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "HeatCompetitorsRelation",
            columns: table => new
            {
                id = table.Column<int>(type: "INTEGER", nullable: false)
                    .Annotation("Sqlite:Autoincrement", true),
                heatId = table.Column<int>(type: "INTEGER", nullable: false),
                competitorId = table.Column<int>(type: "INTEGER", nullable: false),
                lane = table.Column<int>(type: "INTEGER", nullable: false),
                placement = table.Column<int>(type: "INTEGER", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_HeatCompetitorsRelation", x => x.id);
                table.ForeignKey(
                    name: "FK_HeatCompetitorsRelation_Competitors_competitorId",
                    column: x => x.competitorId,
                    principalTable: "Competitors",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_HeatCompetitorsRelation_Heats_heatId",
                    column: x => x.heatId,
                    principalTable: "Heats",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_Competitors_eventId_carNumber",
            table: "Competitors",
            columns: new[] { "eventId", "carNumber" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_HeatCompetitorsRelation_competitorId",
            table: "HeatCompetitorsRelation",
            column: "competitorId");

        migrationBuilder.CreateIndex(
            name: "IX_HeatCompetitorsRelation_heatId_competitorId",
            table: "HeatCompetitorsRelation",
            columns: new[] { "heatId", "competitorId" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_HeatCompetitorsRelation_heatId_lane",
            table: "HeatCompetitorsRelation",
            columns: new[] { "heatId", "lane" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Heats_eventId_sequence",
            table: "Heats",
            columns: new[] { "eventId", "sequence" },
            unique: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "HeatCompetitorsRelation");

        migrationBuilder.DropTable(
            name: "Competitors");

        migrationBuilder.DropTable(
            name: "Heats");

        migrationBuilder.DropTable(
            name: "Events");
    }
}
