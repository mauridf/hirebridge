using HireBridge.Domain.Jobs;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using NpgsqlTypes;
using Pgvector;

namespace HireBridge.Infrastructure.Persistence.Configurations.Job;

public sealed class JobConfiguration : IEntityTypeConfiguration<HireBridge.Domain.Jobs.Job>
{
    public void Configure(EntityTypeBuilder<HireBridge.Domain.Jobs.Job> builder)
    {
        builder.ToTable("jobs", "job");
        builder.HasKey(j => j.Id);

        builder.Property(j => j.Id).HasColumnName("id");
        builder.Property(j => j.CompanyId).HasColumnName("company_id").IsRequired();
        builder.Property(j => j.CreatedBy).HasColumnName("created_by").IsRequired();
        builder.Property(j => j.Title).HasColumnName("title").IsRequired();
        builder.Property(j => j.Slug).HasColumnName("slug").IsRequired();
        builder.Property(j => j.Area).HasColumnName("area");
        builder.Property(j => j.Department).HasColumnName("department");
        builder.Property(j => j.Seniority).HasColumnName("seniority").HasConversion<string>().IsRequired();
        builder.Property(j => j.EducationLevel).HasColumnName("education_level").HasConversion<string>().IsRequired();
        builder.Property(j => j.WorkModel).HasColumnName("work_model").HasConversion<string>().IsRequired();
        builder.Property(j => j.WorkPeriod).HasColumnName("work_period").HasConversion<string>().IsRequired();
        builder.Property(j => j.ContractType).HasColumnName("contract_type").HasConversion<string>().IsRequired();
        builder.Property(j => j.Description).HasColumnName("description").IsRequired();
        builder.Property(j => j.Responsibilities).HasColumnName("responsibilities");
        builder.Property(j => j.Requirements).HasColumnName("requirements");
        builder.Property(j => j.NiceToHave).HasColumnName("nice_to_have");
        builder.Property(j => j.SalaryMinCents).HasColumnName("salary_min_cents");
        builder.Property(j => j.SalaryMaxCents).HasColumnName("salary_max_cents");
        builder.Property(j => j.SalaryCurrency).HasColumnName("salary_currency").IsRequired();
        builder.Property(j => j.SalaryPeriod).HasColumnName("salary_period").IsRequired();
        builder.Property(j => j.SalaryVisible).HasColumnName("salary_visible").IsRequired();
        builder.Property(j => j.VacanciesCount).HasColumnName("vacancies_count").IsRequired();
        builder.Property(j => j.IsPcd).HasColumnName("is_pcd").IsRequired();
        builder.Property(j => j.IsConfidential).HasColumnName("is_confidential").IsRequired();
        builder.Property(j => j.IsFeatured).HasColumnName("is_featured").IsRequired();
        builder.Property(j => j.FeaturedUntil).HasColumnName("featured_until");
        builder.Property(j => j.Status).HasColumnName("status").HasConversion<string>().IsRequired();
        builder.Property(j => j.Visibility).HasColumnName("visibility").HasConversion<string>().IsRequired();
        builder.Property(j => j.PublishedAt).HasColumnName("published_at");
        builder.Property(j => j.ExpiresAt).HasColumnName("expires_at");
        builder.Property(j => j.ClosedAt).HasColumnName("closed_at");
        builder.Property(j => j.ContactName).HasColumnName("contact_name").IsRequired();
        builder.Property(j => j.ContactEmail).HasColumnName("contact_email").HasColumnType("citext").IsRequired();
        builder.Property(j => j.ContactPhone).HasColumnName("contact_phone");
        builder.Property(j => j.ApplyLimit).HasColumnName("apply_limit");
        builder.Property(j => j.RequireResume).HasColumnName("require_resume").IsRequired();
        builder.Property(j => j.RequireCoverLetter).HasColumnName("require_cover_letter").IsRequired();
        builder.Property(j => j.ViewsCount).HasColumnName("views_count").IsRequired();
        builder.Property(j => j.ApplicationsCount).HasColumnName("applications_count").IsRequired();
        builder.Property(j => j.AiGenerated).HasColumnName("ai_generated").IsRequired();
        builder.Property(j => j.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.Property(j => j.UpdatedAt).HasColumnName("updated_at").IsRequired();
        builder.Property(j => j.DeletedAt).HasColumnName("deleted_at");
        // search_vector é gerada por trigger no banco (nunca escrita pela aplicação);
        // o parse client-side só existe para completar o mapeamento do tipo tsvector.
#pragma warning disable CS0618
        builder.Property(j => j.SearchVector).HasColumnName("search_vector").HasColumnType("tsvector")
            .HasConversion(v => v == null ? null : NpgsqlTsVector.Parse(v), v => v == null ? null : v.ToString());
#pragma warning restore CS0618
        builder.Property(j => j.Embedding).HasColumnName("embedding").HasColumnType("vector(1536)")
            .HasConversion(v => v == null ? null : new Vector(v), v => v == null ? null : v.ToArray())
            .Metadata.SetValueComparer(new ValueComparer<float[]>(
                (a, b) => a == null ? b == null : b != null && a.SequenceEqual(b),
                v => v == null ? 0 : v.Aggregate(0, (h, x) => HashCode.Combine(h, x)),
                v => v == null ? Array.Empty<float>() : v.ToArray()));

        builder.OwnsMany(j => j.Locations, l =>
        {
            l.ToTable("job_locations", "job");
            l.WithOwner().HasForeignKey(x => x.JobId);
            l.HasKey(x => x.Id);
            l.Property(x => x.Id).HasColumnName("id");
            l.Property(x => x.JobId).HasColumnName("job_id");
            l.Property(x => x.Label).HasColumnName("label");
            l.Property(x => x.Zipcode).HasColumnName("zipcode");
            l.Property(x => x.Street).HasColumnName("street");
            l.Property(x => x.Number).HasColumnName("number");
            l.Property(x => x.Complement).HasColumnName("complement");
            l.Property(x => x.District).HasColumnName("district");
            l.Property(x => x.City).HasColumnName("city");
            l.Property(x => x.State).HasColumnName("state");
            l.Property(x => x.Country).HasColumnName("country");
            l.Property(x => x.Latitude).HasColumnName("latitude").HasColumnType("numeric(9,6)");
            l.Property(x => x.Longitude).HasColumnName("longitude").HasColumnType("numeric(9,6)");
            l.Property(x => x.IsRemoteAnywhere).HasColumnName("is_remote_anywhere");
            l.Property(x => x.IsPrimary).HasColumnName("is_primary");
            l.Property(x => x.CreatedAt).HasColumnName("created_at");
        });

        builder.OwnsMany(j => j.Skills, s =>
        {
            s.ToTable("job_skills", "job");
            s.WithOwner().HasForeignKey(x => x.JobId);
            s.HasKey(x => new { x.JobId, x.SkillId });
            s.Property(x => x.JobId).HasColumnName("job_id");
            s.Property(x => x.SkillId).HasColumnName("skill_id");
            s.Property(x => x.IsRequired).HasColumnName("is_required");
            s.Property(x => x.Weight).HasColumnName("weight").HasColumnType("numeric(4,2)");
            s.Property(x => x.MinYears).HasColumnName("min_years").HasColumnType("numeric(4,1)");
            s.Property(x => x.Level).HasColumnName("level");
        });

        builder.OwnsMany(j => j.Benefits, b =>
        {
            b.ToTable("job_benefits", "job");
            b.WithOwner().HasForeignKey(x => x.JobId);
            b.HasKey(x => x.Id);
            b.Property(x => x.Id).HasColumnName("id");
            b.Property(x => x.JobId).HasColumnName("job_id");
            b.Property(x => x.Name).HasColumnName("name");
            b.Property(x => x.Description).HasColumnName("description");
            b.Property(x => x.ValueCents).HasColumnName("value_cents");
            b.Property(x => x.SortOrder).HasColumnName("sort_order");
        });

        builder.OwnsMany(j => j.ScreeningQuestions, q =>
        {
            q.ToTable("job_screening_questions", "job");
            q.WithOwner().HasForeignKey(x => x.JobId);
            q.HasKey(x => x.Id);
            q.Property(x => x.Id).HasColumnName("id");
            q.Property(x => x.JobId).HasColumnName("job_id");
            q.Property(x => x.Question).HasColumnName("question");
            q.Property(x => x.Kind).HasColumnName("kind").HasConversion<string>();
            q.Property(x => x.Options).HasColumnName("options").HasColumnType("jsonb");
            q.Property(x => x.IsRequired).HasColumnName("is_required");
            q.Property(x => x.IsKnockout).HasColumnName("is_knockout");
            q.Property(x => x.ExpectedAnswer).HasColumnName("expected_answer");
            q.Property(x => x.SortOrder).HasColumnName("sort_order");
            q.Property(x => x.CreatedAt).HasColumnName("created_at");
        });

        builder.OwnsMany(j => j.Stages, st =>
        {
            st.ToTable("job_stages", "job");
            st.WithOwner().HasForeignKey(x => x.JobId);
            st.HasKey(x => x.Id);
            st.Property(x => x.Id).HasColumnName("id");
            st.Property(x => x.JobId).HasColumnName("job_id");
            st.Property(x => x.Name).HasColumnName("name");
            st.Property(x => x.Kind).HasColumnName("kind").HasConversion<string>();
            st.Property(x => x.SortOrder).HasColumnName("sort_order");
            st.Property(x => x.SlaDays).HasColumnName("sla_days");
            st.Property(x => x.IsDefault).HasColumnName("is_default");
            st.Property(x => x.CreatedAt).HasColumnName("created_at");
        });

        builder.HasIndex(j => new { j.CompanyId, j.Slug }).IsUnique().HasDatabaseName("ux_jobs_company_slug");
        builder.HasIndex(j => new { j.CompanyId, j.Status, j.PublishedAt }).HasDatabaseName("ix_jobs_company_status");
        builder.HasIndex(j => j.PublishedAt).HasDatabaseName("ix_jobs_published").HasFilter("status = 'Published'");
        builder.HasIndex(j => new { j.WorkModel, j.ContractType, j.Seniority }).HasDatabaseName("ix_jobs_location_model");

        builder.Ignore(j => j.DomainEvents);
    }
}
