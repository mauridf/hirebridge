using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HireBridge.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddCandidate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "candidate");

            migrationBuilder.CreateTable(
                name: "candidate_certifications",
                schema: "candidate",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "text", nullable: false),
                    issuer = table.Column<string>(type: "text", nullable: true),
                    issue_date = table.Column<DateOnly>(type: "date", nullable: true),
                    expiry_date = table.Column<DateOnly>(type: "date", nullable: true),
                    credential_url = table.Column<string>(type: "text", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_candidate_certifications", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "candidate_documents",
                schema: "candidate",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    kind = table.Column<string>(type: "text", nullable: false),
                    file_id = table.Column<Guid>(type: "uuid", nullable: false),
                    original_name = table.Column<string>(type: "text", nullable: true),
                    parsed_text = table.Column<string>(type: "text", nullable: true),
                    parsed_data = table.Column<string>(type: "jsonb", nullable: true),
                    is_primary = table.Column<bool>(type: "boolean", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_candidate_documents", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "candidate_education",
                schema: "candidate",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    institution = table.Column<string>(type: "text", nullable: false),
                    degree = table.Column<string>(type: "text", nullable: false),
                    field_of_study = table.Column<string>(type: "text", nullable: true),
                    level = table.Column<string>(type: "text", nullable: false),
                    start_year = table.Column<int>(type: "integer", nullable: true),
                    end_year = table.Column<int>(type: "integer", nullable: true),
                    status = table.Column<string>(type: "text", nullable: false),
                    description = table.Column<string>(type: "text", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_candidate_education", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "candidate_experiences",
                schema: "candidate",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    company_name = table.Column<string>(type: "text", nullable: false),
                    title = table.Column<string>(type: "text", nullable: false),
                    employment_type = table.Column<string>(type: "text", nullable: true),
                    location = table.Column<string>(type: "text", nullable: true),
                    work_model = table.Column<string>(type: "text", nullable: true),
                    start_date = table.Column<DateOnly>(type: "date", nullable: false),
                    end_date = table.Column<DateOnly>(type: "date", nullable: true),
                    is_current = table.Column<bool>(type: "boolean", nullable: false),
                    description = table.Column<string>(type: "text", nullable: true),
                    achievements = table.Column<string>(type: "jsonb", nullable: false),
                    skills = table.Column<string[]>(type: "text[]", nullable: false),
                    sort_order = table.Column<int>(type: "integer", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_candidate_experiences", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "candidate_languages",
                schema: "candidate",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    language = table.Column<string>(type: "text", nullable: false),
                    proficiency = table.Column<string>(type: "text", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_candidate_languages", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "candidate_preferences",
                schema: "candidate",
                columns: table => new
                {
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    desired_titles = table.Column<string[]>(type: "text[]", nullable: false),
                    desired_locations = table.Column<string[]>(type: "text[]", nullable: false),
                    desired_work_models = table.Column<string[]>(type: "text[]", nullable: false),
                    desired_contracts = table.Column<string[]>(type: "text[]", nullable: false),
                    desired_industries = table.Column<string[]>(type: "text[]", nullable: false),
                    min_salary_cents = table.Column<int>(type: "integer", nullable: true),
                    availability = table.Column<string>(type: "text", nullable: true),
                    relocate = table.Column<bool>(type: "boolean", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Id = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_candidate_preferences", x => x.user_id);
                });

            migrationBuilder.CreateTable(
                name: "candidate_profiles",
                schema: "candidate",
                columns: table => new
                {
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    headline = table.Column<string>(type: "text", nullable: true),
                    summary = table.Column<string>(type: "text", nullable: true),
                    birth_date = table.Column<DateOnly>(type: "date", nullable: true),
                    pronouns = table.Column<string>(type: "text", nullable: true),
                    zipcode = table.Column<string>(type: "text", nullable: true),
                    street = table.Column<string>(type: "text", nullable: true),
                    number = table.Column<string>(type: "text", nullable: true),
                    complement = table.Column<string>(type: "text", nullable: true),
                    district = table.Column<string>(type: "text", nullable: true),
                    city = table.Column<string>(type: "text", nullable: true),
                    state = table.Column<string>(type: "text", nullable: true),
                    country = table.Column<string>(type: "text", nullable: false),
                    latitude = table.Column<decimal>(type: "numeric(9,6)", nullable: true),
                    longitude = table.Column<decimal>(type: "numeric(9,6)", nullable: true),
                    linkedin_url = table.Column<string>(type: "text", nullable: true),
                    github_url = table.Column<string>(type: "text", nullable: true),
                    portfolio_url = table.Column<string>(type: "text", nullable: true),
                    website_url = table.Column<string>(type: "text", nullable: true),
                    desired_role = table.Column<string>(type: "text", nullable: true),
                    desired_seniority = table.Column<string>(type: "text", nullable: true),
                    desired_salary_cents = table.Column<int>(type: "integer", nullable: true),
                    salary_currency = table.Column<string>(type: "text", nullable: false),
                    availability = table.Column<string>(type: "text", nullable: true),
                    willing_to_relocate = table.Column<bool>(type: "boolean", nullable: false),
                    visibility = table.Column<string>(type: "text", nullable: false),
                    completeness = table.Column<short>(type: "smallint", nullable: false),
                    ats_score = table.Column<short>(type: "smallint", nullable: true),
                    is_pcd = table.Column<bool>(type: "boolean", nullable: false),
                    pcd_description = table.Column<string>(type: "text", nullable: true),
                    gender = table.Column<string>(type: "text", nullable: true),
                    race_color = table.Column<string>(type: "text", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    deleted_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    Id = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_candidate_profiles", x => x.user_id);
                });

            migrationBuilder.CreateTable(
                name: "candidate_projects",
                schema: "candidate",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "text", nullable: false),
                    description = table.Column<string>(type: "text", nullable: true),
                    url = table.Column<string>(type: "text", nullable: true),
                    stack = table.Column<string[]>(type: "text[]", nullable: false),
                    start_date = table.Column<DateOnly>(type: "date", nullable: true),
                    end_date = table.Column<DateOnly>(type: "date", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_candidate_projects", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "candidate_resumes",
                schema: "candidate",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "text", nullable: false),
                    template = table.Column<string>(type: "text", nullable: false),
                    target_job_id = table.Column<Guid>(type: "uuid", nullable: true),
                    content = table.Column<string>(type: "jsonb", nullable: false),
                    status = table.Column<string>(type: "text", nullable: false),
                    ats_score = table.Column<short>(type: "smallint", nullable: true),
                    ats_report = table.Column<string>(type: "jsonb", nullable: true),
                    pdf_file_id = table.Column<Guid>(type: "uuid", nullable: true),
                    docx_file_id = table.Column<Guid>(type: "uuid", nullable: true),
                    is_primary = table.Column<bool>(type: "boolean", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_candidate_resumes", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "candidate_skills",
                schema: "candidate",
                columns: table => new
                {
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    skill_id = table.Column<Guid>(type: "uuid", nullable: false),
                    level = table.Column<string>(type: "text", nullable: false),
                    years_experience = table.Column<decimal>(type: "numeric(4,1)", nullable: true),
                    evidence = table.Column<string>(type: "text", nullable: true),
                    Id = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_candidate_skills", x => new { x.user_id, x.skill_id });
                });

            migrationBuilder.CreateIndex(
                name: "ix_education_user",
                schema: "candidate",
                table: "candidate_education",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "ix_experiences_user",
                schema: "candidate",
                table: "candidate_experiences",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "ix_candidate_profiles_visibility",
                schema: "candidate",
                table: "candidate_profiles",
                column: "visibility");

            migrationBuilder.CreateIndex(
                name: "ix_resumes_user",
                schema: "candidate",
                table: "candidate_resumes",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "ix_candidate_skills_skill",
                schema: "candidate",
                table: "candidate_skills",
                column: "skill_id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "candidate_certifications",
                schema: "candidate");

            migrationBuilder.DropTable(
                name: "candidate_documents",
                schema: "candidate");

            migrationBuilder.DropTable(
                name: "candidate_education",
                schema: "candidate");

            migrationBuilder.DropTable(
                name: "candidate_experiences",
                schema: "candidate");

            migrationBuilder.DropTable(
                name: "candidate_languages",
                schema: "candidate");

            migrationBuilder.DropTable(
                name: "candidate_preferences",
                schema: "candidate");

            migrationBuilder.DropTable(
                name: "candidate_profiles",
                schema: "candidate");

            migrationBuilder.DropTable(
                name: "candidate_projects",
                schema: "candidate");

            migrationBuilder.DropTable(
                name: "candidate_resumes",
                schema: "candidate");

            migrationBuilder.DropTable(
                name: "candidate_skills",
                schema: "candidate");
        }
    }
}
