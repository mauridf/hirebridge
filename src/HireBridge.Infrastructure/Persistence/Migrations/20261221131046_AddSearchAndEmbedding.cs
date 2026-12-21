using Microsoft.EntityFrameworkCore.Migrations;
using NpgsqlTypes;
using Pgvector;

#nullable disable

namespace HireBridge.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddSearchAndEmbedding : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterDatabase()
                .Annotation("Npgsql:PostgresExtension:citext", ",,")
                .Annotation("Npgsql:PostgresExtension:vector", ",,")
                .OldAnnotation("Npgsql:PostgresExtension:citext", ",,");

            migrationBuilder.AddColumn<Vector>(
                name: "embedding",
                schema: "job",
                table: "jobs",
                type: "vector(1536)",
                nullable: true);

            migrationBuilder.AddColumn<NpgsqlTsVector>(
                name: "search_vector",
                schema: "job",
                table: "jobs",
                type: "tsvector",
                nullable: true);

            migrationBuilder.AddColumn<Vector>(
                name: "embedding",
                schema: "candidate",
                table: "candidate_profiles",
                type: "vector(1536)",
                nullable: true);

            migrationBuilder.AddColumn<NpgsqlTsVector>(
                name: "search_vector",
                schema: "candidate",
                table: "candidate_profiles",
                type: "tsvector",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "embedding",
                schema: "job",
                table: "jobs");

            migrationBuilder.DropColumn(
                name: "search_vector",
                schema: "job",
                table: "jobs");

            migrationBuilder.DropColumn(
                name: "embedding",
                schema: "candidate",
                table: "candidate_profiles");

            migrationBuilder.DropColumn(
                name: "search_vector",
                schema: "candidate",
                table: "candidate_profiles");

            migrationBuilder.AlterDatabase()
                .Annotation("Npgsql:PostgresExtension:citext", ",,")
                .OldAnnotation("Npgsql:PostgresExtension:citext", ",,")
                .OldAnnotation("Npgsql:PostgresExtension:vector", ",,");
        }
    }
}
