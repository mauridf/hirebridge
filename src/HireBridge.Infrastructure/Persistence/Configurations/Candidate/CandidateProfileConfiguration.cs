using HireBridge.Domain.Candidates;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using NpgsqlTypes;
using Pgvector;

namespace HireBridge.Infrastructure.Persistence.Configurations.Candidate;

public sealed class CandidateProfileConfiguration : IEntityTypeConfiguration<CandidateProfile>
{
    public void Configure(EntityTypeBuilder<CandidateProfile> builder)
    {
        builder.ToTable("candidate_profiles", "candidate");
        builder.HasKey(p => p.UserId);

        builder.Property(p => p.UserId).HasColumnName("user_id");
        builder.Property(p => p.Headline).HasColumnName("headline");
        builder.Property(p => p.Summary).HasColumnName("summary");
        builder.Property(p => p.BirthDate).HasColumnName("birth_date");
        builder.Property(p => p.Pronouns).HasColumnName("pronouns");
        builder.Property(p => p.Zipcode).HasColumnName("zipcode");
        builder.Property(p => p.Street).HasColumnName("street");
        builder.Property(p => p.Number).HasColumnName("number");
        builder.Property(p => p.Complement).HasColumnName("complement");
        builder.Property(p => p.District).HasColumnName("district");
        builder.Property(p => p.City).HasColumnName("city");
        builder.Property(p => p.State).HasColumnName("state");
        builder.Property(p => p.Country).HasColumnName("country").IsRequired();
        builder.Property(p => p.Latitude).HasColumnName("latitude").HasColumnType("numeric(9,6)");
        builder.Property(p => p.Longitude).HasColumnName("longitude").HasColumnType("numeric(9,6)");
        builder.Property(p => p.LinkedinUrl).HasColumnName("linkedin_url");
        builder.Property(p => p.GithubUrl).HasColumnName("github_url");
        builder.Property(p => p.PortfolioUrl).HasColumnName("portfolio_url");
        builder.Property(p => p.WebsiteUrl).HasColumnName("website_url");
        builder.Property(p => p.DesiredRole).HasColumnName("desired_role");
        builder.Property(p => p.DesiredSeniority).HasColumnName("desired_seniority");
        builder.Property(p => p.DesiredSalaryCents).HasColumnName("desired_salary_cents");
        builder.Property(p => p.SalaryCurrency).HasColumnName("salary_currency").IsRequired();
        builder.Property(p => p.Availability).HasColumnName("availability").HasConversion<string>();
        builder.Property(p => p.WillingToRelocate).HasColumnName("willing_to_relocate").IsRequired();
        builder.Property(p => p.Visibility).HasColumnName("visibility").HasConversion<string>().IsRequired();
        builder.Property(p => p.Completeness).HasColumnName("completeness").IsRequired();
        builder.Property(p => p.AtsScore).HasColumnName("ats_score");
        builder.Property(p => p.IsPcd).HasColumnName("is_pcd").IsRequired();
        builder.Property(p => p.PcdDescription).HasColumnName("pcd_description");
        builder.Property(p => p.Gender).HasColumnName("gender");
        builder.Property(p => p.RaceColor).HasColumnName("race_color");
        builder.Property(p => p.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.Property(p => p.UpdatedAt).HasColumnName("updated_at").IsRequired();
        builder.Property(p => p.DeletedAt).HasColumnName("deleted_at");
        // search_vector é gerada por trigger no banco (nunca escrita pela aplicação);
        // o parse client-side só existe para completar o mapeamento do tipo tsvector.
#pragma warning disable CS0618
        builder.Property(p => p.SearchVector).HasColumnName("search_vector").HasColumnType("tsvector")
            .HasConversion(v => v == null ? null : NpgsqlTsVector.Parse(v), v => v == null ? null : v.ToString());
#pragma warning restore CS0618
        builder.Property(p => p.Embedding).HasColumnName("embedding").HasColumnType("vector(1536)")
            .HasConversion(v => v == null ? null : new Vector(v), v => v == null ? null : v.ToArray())
            .Metadata.SetValueComparer(new ValueComparer<float[]>(
                (a, b) => a == null ? b == null : b != null && a.SequenceEqual(b),
                v => v == null ? 0 : v.Aggregate(0, (h, x) => HashCode.Combine(h, x)),
                v => v == null ? Array.Empty<float>() : v.ToArray()));

        builder.HasIndex(p => p.Visibility).HasDatabaseName("ix_candidate_profiles_visibility");
        builder.Ignore(p => p.DomainEvents);
    }
}
