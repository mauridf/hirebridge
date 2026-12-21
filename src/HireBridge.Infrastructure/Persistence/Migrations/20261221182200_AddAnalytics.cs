using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HireBridge.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddAnalytics : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "analytics");

            migrationBuilder.CreateTable(
                name: "daily_company_metrics",
                schema: "analytics",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    company_id = table.Column<Guid>(type: "uuid", nullable: false),
                    day = table.Column<DateOnly>(type: "date", nullable: false),
                    active_jobs = table.Column<int>(type: "integer", nullable: false),
                    new_jobs = table.Column<int>(type: "integer", nullable: false),
                    job_views = table.Column<int>(type: "integer", nullable: false),
                    landing_views = table.Column<int>(type: "integer", nullable: false),
                    applications = table.Column<int>(type: "integer", nullable: false),
                    interviews = table.Column<int>(type: "integer", nullable: false),
                    offers = table.Column<int>(type: "integer", nullable: false),
                    hires = table.Column<int>(type: "integer", nullable: false),
                    avg_match_score = table.Column<decimal>(type: "numeric(5,2)", nullable: true),
                    avg_time_to_hire_days = table.Column<decimal>(type: "numeric(6,2)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_daily_company_metrics", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "daily_platform_metrics",
                schema: "analytics",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    day = table.Column<DateOnly>(type: "date", nullable: false),
                    active_companies = table.Column<int>(type: "integer", nullable: false),
                    new_companies = table.Column<int>(type: "integer", nullable: false),
                    active_candidates = table.Column<int>(type: "integer", nullable: false),
                    new_candidates = table.Column<int>(type: "integer", nullable: false),
                    published_jobs = table.Column<int>(type: "integer", nullable: false),
                    applications = table.Column<int>(type: "integer", nullable: false),
                    hires = table.Column<int>(type: "integer", nullable: false),
                    mrr_cents = table.Column<long>(type: "bigint", nullable: false),
                    ai_runs = table.Column<int>(type: "integer", nullable: false),
                    ai_cost_usd = table.Column<decimal>(type: "numeric(12,4)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_daily_platform_metrics", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "events",
                schema: "analytics",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    company_id = table.Column<Guid>(type: "uuid", nullable: true),
                    user_id = table.Column<Guid>(type: "uuid", nullable: true),
                    session_id = table.Column<string>(type: "text", nullable: true),
                    event_name = table.Column<string>(type: "text", nullable: false),
                    entity_type = table.Column<string>(type: "text", nullable: true),
                    entity_id = table.Column<Guid>(type: "uuid", nullable: true),
                    properties = table.Column<string>(type: "jsonb", nullable: false),
                    occurred_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    ip_hash = table.Column<string>(type: "text", nullable: true),
                    user_agent_hash = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_events", x => x.id);
                });

            migrationBuilder.CreateIndex(
                name: "ux_daily_company_metrics",
                schema: "analytics",
                table: "daily_company_metrics",
                columns: new[] { "company_id", "day" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ux_daily_platform_metrics",
                schema: "analytics",
                table: "daily_platform_metrics",
                column: "day",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_events_company_time",
                schema: "analytics",
                table: "events",
                columns: new[] { "company_id", "occurred_at" });

            migrationBuilder.CreateIndex(
                name: "ix_events_name_time",
                schema: "analytics",
                table: "events",
                columns: new[] { "event_name", "occurred_at" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "daily_company_metrics",
                schema: "analytics");

            migrationBuilder.DropTable(
                name: "daily_platform_metrics",
                schema: "analytics");

            migrationBuilder.DropTable(
                name: "events",
                schema: "analytics");
        }
    }
}
