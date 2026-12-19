using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HireBridge.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddApplicationSlaAndPriority : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "priority",
                schema: "ats",
                table: "applications",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<DateTime>(
                name: "sla_due_at",
                schema: "ats",
                table: "applications",
                type: "timestamp with time zone",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "priority",
                schema: "ats",
                table: "applications");

            migrationBuilder.DropColumn(
                name: "sla_due_at",
                schema: "ats",
                table: "applications");
        }
    }
}
