using HireBridge.Domain.Billing;
using HireBridge.Domain.Billing.Enums;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence.Seed;

public static class BillingSeeder
{
    public static async Task SeedAsync(HireBridgeDbContext db, CancellationToken ct = default)
    {
        if (await db.Plans.AnyAsync(ct)) return;

        db.Plans.AddRange(
            Plan.Create("company_free", PlanAudience.Company, "Free", "Para começar a contratar", 0, 0,
                """{"maxActiveJobs":2,"maxMembers":1,"aiCredits":50}""", """["landing_page","ats","pipeline"]""", 1),
            Plan.Create("growth", PlanAudience.Company, "Growth", "Mais popular", 19900, 199000,
                """{"maxActiveJobs":15,"maxMembers":10,"aiCredits":500}""", """["landing_page","ats","pipeline","matching","analytics","ai"]""", 2),
            Plan.Create("scale", PlanAudience.Company, "Scale", "Para consultorias", 49900, 499000,
                """{"maxActiveJobs":-1,"maxMembers":50,"aiCredits":3000}""", """["landing_page","ats","pipeline","matching","analytics","ai","custom_domain","api","webhooks"]""", 3),
            Plan.Create("candidate_free", PlanAudience.Candidate, "Candidato Free", "Grátis", 0, 0,
                """{"aiCredits":20,"maxResumes":1}""", """["profile","resume_ats","apply"]""", 10),
            Plan.Create("candidate_pro", PlanAudience.Candidate, "Candidato Pro", "Assinatura mensal", 1990, 19900,
                """{"aiCredits":200,"maxResumes":-1}""", """["profile","resume_ats","apply","ai_priority","tailor"]""", 11)
        );
        await db.SaveChangesAsync(ct);
    }
}
