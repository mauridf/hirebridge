using Testcontainers.PostgreSql;
using Xunit;

namespace HireBridge.IntegrationTests.Fixtures;

/// <summary>
/// Sobe um PostgreSQL 17 (pgvector) via Testcontainers para os testes de integração.
/// </summary>
public sealed class PostgresFixture : IAsyncLifetime
{
    private readonly PostgreSqlContainer _container = new PostgreSqlBuilder("pgvector/pgvector:pg17")
        .WithDatabase("hirebridge_test")
        .WithUsername("hirebridge")
        .WithPassword("hirebridge_test_password")
        .Build();

    public string ConnectionString => _container.GetConnectionString();

    public async Task InitializeAsync()
    {
        await _container.StartAsync();

        // Aplica extensões e schemas (initdb)
        await _container.ExecScriptAsync("""
            CREATE EXTENSION IF NOT EXISTS pgcrypto;
            CREATE EXTENSION IF NOT EXISTS citext;
            CREATE EXTENSION IF NOT EXISTS vector;
            CREATE EXTENSION IF NOT EXISTS pg_trgm;
            CREATE EXTENSION IF NOT EXISTS unaccent;
            CREATE EXTENSION IF NOT EXISTS btree_gin;
            CREATE SCHEMA IF NOT EXISTS iam;
            """);
    }

    public async Task DisposeAsync()
    {
        await _container.DisposeAsync();
    }
}

[CollectionDefinition("Postgres")]
public sealed class PostgresCollection : ICollectionFixture<PostgresFixture>;
