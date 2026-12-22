using HireBridge.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using Testcontainers.PostgreSql;
using Xunit;

namespace HireBridge.IntegrationTests.Fixtures;

/// <summary>
/// Sobe PostgreSQL 17 (pgvector) via Testcontainers, cria as extensões, schemas,
/// o role hb_app (não-superuser) para testar RLS, e aplica as migrations + RLS.
/// </summary>
public sealed class PostgresFixture : IAsyncLifetime
{
    private readonly PostgreSqlContainer _container = new PostgreSqlBuilder("pgvector/pgvector:pg17")
        .WithDatabase("hirebridge_test")
        .WithUsername("hirebridge")
        .WithPassword("hirebridge_test_password")
        .Build();

    public string AdminConnectionString => _container.GetConnectionString();
    public string AppConnectionString { get; private set; } = "";

    public async Task InitializeAsync()
    {
        await _container.StartAsync();

        await _container.ExecScriptAsync("""
            CREATE EXTENSION IF NOT EXISTS pgcrypto;
            CREATE EXTENSION IF NOT EXISTS citext;
            CREATE EXTENSION IF NOT EXISTS vector;
            CREATE EXTENSION IF NOT EXISTS pg_trgm;
            CREATE EXTENSION IF NOT EXISTS unaccent;
            CREATE EXTENSION IF NOT EXISTS btree_gin;
            CREATE SCHEMA IF NOT EXISTS iam;
            CREATE SCHEMA IF NOT EXISTS company;
            CREATE SCHEMA IF NOT EXISTS job;
            CREATE SCHEMA IF NOT EXISTS candidate;
            CREATE SCHEMA IF NOT EXISTS ats;
            CREATE SCHEMA IF NOT EXISTS content;
            CREATE SCHEMA IF NOT EXISTS ai;
            CREATE SCHEMA IF NOT EXISTS billing;
            CREATE SCHEMA IF NOT EXISTS analytics;
            CREATE SCHEMA IF NOT EXISTS notify;
            CREATE SCHEMA IF NOT EXISTS integration;
            CREATE SCHEMA IF NOT EXISTS admin;

            DO $$
            BEGIN
                IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'hb_app') THEN
                    CREATE ROLE hb_app LOGIN PASSWORD 'hb_app_test_password';
                END IF;
            END $$;

            GRANT USAGE ON SCHEMA iam, company, job, candidate, ats, content, ai, billing, analytics, notify, integration, admin TO hb_app;
            """);

        var appConnection = new NpgsqlConnectionStringBuilder(_container.GetConnectionString())
        {
            Username = "hb_app",
            Password = "hb_app_test_password"
        };
        AppConnectionString = appConnection.ConnectionString;

        await using (var db = new HireBridgeDbContext(
            new DbContextOptionsBuilder<HireBridgeDbContext>()
                .UseNpgsql(AdminConnectionString, o => o.UseVector())
                .Options))
        {
            await db.Database.MigrateAsync();
        }

        var rlsSql = await File.ReadAllTextAsync(FindInitScript("03-rls.sql"));
        await _container.ExecScriptAsync(rlsSql);
    }

    public async Task DisposeAsync() => await _container.DisposeAsync();

    private static string FindInitScript(string fileName)
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir is not null)
        {
            var candidate = Path.Combine(dir.FullName, "infra", "initdb", fileName);
            if (File.Exists(candidate)) return candidate;
            dir = dir.Parent;
        }

        throw new FileNotFoundException($"Script não encontrado: infra/initdb/{fileName}");
    }
}

[CollectionDefinition("Postgres")]
public sealed class PostgresCollection : ICollectionFixture<PostgresFixture>;
