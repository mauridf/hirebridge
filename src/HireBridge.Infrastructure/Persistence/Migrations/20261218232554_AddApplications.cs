using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HireBridge.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddApplications : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "ats");

            migrationBuilder.CreateTable(
                name: "applications",
                schema: "ats",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    job_id = table.Column<Guid>(type: "uuid", nullable: false),
                    company_id = table.Column<Guid>(type: "uuid", nullable: false),
                    candidate_id = table.Column<Guid>(type: "uuid", nullable: false),
                    stage_id = table.Column<Guid>(type: "uuid", nullable: true),
                    status = table.Column<string>(type: "text", nullable: false),
                    source = table.Column<string>(type: "text", nullable: false),
                    resume_id = table.Column<Guid>(type: "uuid", nullable: true),
                    cover_letter = table.Column<string>(type: "text", nullable: true),
                    match_score = table.Column<short>(type: "smallint", nullable: true),
                    match_breakdown = table.Column<string>(type: "jsonb", nullable: true),
                    rejection_reason = table.Column<string>(type: "text", nullable: true),
                    rejected_by = table.Column<Guid>(type: "uuid", nullable: true),
                    rejected_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    withdrawn_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    hired_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    applied_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    last_stage_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_applications", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "talent_pool_entries",
                schema: "ats",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    company_id = table.Column<Guid>(type: "uuid", nullable: false),
                    candidate_id = table.Column<Guid>(type: "uuid", nullable: false),
                    source = table.Column<string>(type: "text", nullable: false),
                    tags = table.Column<string[]>(type: "text[]", nullable: false),
                    notes = table.Column<string>(type: "text", nullable: true),
                    consent_id = table.Column<long>(type: "bigint", nullable: true),
                    expires_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_talent_pool_entries", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "application_answers",
                schema: "ats",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    application_id = table.Column<Guid>(type: "uuid", nullable: false),
                    question_id = table.Column<Guid>(type: "uuid", nullable: false),
                    answer = table.Column<string>(type: "jsonb", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_application_answers", x => x.id);
                    table.ForeignKey(
                        name: "FK_application_answers_applications_application_id",
                        column: x => x.application_id,
                        principalSchema: "ats",
                        principalTable: "applications",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "application_events",
                schema: "ats",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    application_id = table.Column<Guid>(type: "uuid", nullable: false),
                    type = table.Column<string>(type: "text", nullable: false),
                    from_status = table.Column<string>(type: "text", nullable: true),
                    to_status = table.Column<string>(type: "text", nullable: true),
                    from_stage_id = table.Column<Guid>(type: "uuid", nullable: true),
                    to_stage_id = table.Column<Guid>(type: "uuid", nullable: true),
                    actor_id = table.Column<Guid>(type: "uuid", nullable: true),
                    note = table.Column<string>(type: "text", nullable: true),
                    metadata = table.Column<string>(type: "jsonb", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_application_events", x => x.id);
                    table.ForeignKey(
                        name: "FK_application_events_applications_application_id",
                        column: x => x.application_id,
                        principalSchema: "ats",
                        principalTable: "applications",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "application_notes",
                schema: "ats",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    application_id = table.Column<Guid>(type: "uuid", nullable: false),
                    author_id = table.Column<Guid>(type: "uuid", nullable: false),
                    body = table.Column<string>(type: "text", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_application_notes", x => x.id);
                    table.ForeignKey(
                        name: "FK_application_notes_applications_application_id",
                        column: x => x.application_id,
                        principalSchema: "ats",
                        principalTable: "applications",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_application_answers_application_id",
                schema: "ats",
                table: "application_answers",
                column: "application_id");

            migrationBuilder.CreateIndex(
                name: "IX_application_events_application_id",
                schema: "ats",
                table: "application_events",
                column: "application_id");

            migrationBuilder.CreateIndex(
                name: "IX_application_notes_application_id",
                schema: "ats",
                table: "application_notes",
                column: "application_id");

            migrationBuilder.CreateIndex(
                name: "ix_applications_candidate",
                schema: "ats",
                table: "applications",
                columns: new[] { "candidate_id", "applied_at" });

            migrationBuilder.CreateIndex(
                name: "ix_applications_company_status",
                schema: "ats",
                table: "applications",
                columns: new[] { "company_id", "status", "applied_at" });

            migrationBuilder.CreateIndex(
                name: "ix_applications_job_stage",
                schema: "ats",
                table: "applications",
                columns: new[] { "job_id", "stage_id" });

            migrationBuilder.CreateIndex(
                name: "ux_applications_job_candidate",
                schema: "ats",
                table: "applications",
                columns: new[] { "job_id", "candidate_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_talent_pool_company",
                schema: "ats",
                table: "talent_pool_entries",
                columns: new[] { "company_id", "expires_at" });

            migrationBuilder.CreateIndex(
                name: "ux_talent_pool_company_candidate",
                schema: "ats",
                table: "talent_pool_entries",
                columns: new[] { "company_id", "candidate_id" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "application_answers",
                schema: "ats");

            migrationBuilder.DropTable(
                name: "application_events",
                schema: "ats");

            migrationBuilder.DropTable(
                name: "application_notes",
                schema: "ats");

            migrationBuilder.DropTable(
                name: "talent_pool_entries",
                schema: "ats");

            migrationBuilder.DropTable(
                name: "applications",
                schema: "ats");
        }
    }
}
