using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Derby.Api.Migrations;

/// <inheritdoc />
public partial class _20261221135026_EventDateAsText : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AlterColumn<DateOnly>(
            name: "date",
            table: "Events",
            type: "TEXT",
            nullable: false,
            oldClrType: typeof(long),
            oldType: "INTEGER");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AlterColumn<long>(
            name: "date",
            table: "Events",
            type: "INTEGER",
            nullable: false,
            oldClrType: typeof(DateOnly),
            oldType: "TEXT");
    }
}
