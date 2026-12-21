using HireBridge.Domain.Admin;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence.Seed;

public static class AdminSeeder
{
    public static async Task SeedAsync(HireBridgeDbContext db, CancellationToken ct = default)
    {
        if (!await db.FeatureFlags.AnyAsync(ct))
        {
            db.FeatureFlags.AddRange(
                FeatureFlag.Create("ai_enabled", "Habilita funcionalidades de IA", true, 100, "{}"),
                FeatureFlag.Create("billing_enabled", "Habilita cobrança", true, 100, "{}"),
                FeatureFlag.Create("public_profiles", "Perfis públicos de candidato", false, 0, "{}"),
                FeatureFlag.Create("custom_domains", "Domínio próprio na landing (Scale)", true, 100, "{}"));
            await db.SaveChangesAsync(ct);
        }

        if (!await db.PlatformSettings.AnyAsync(ct))
        {
            db.PlatformSettings.AddRange(
                PlatformSetting.Create("support_email", "\"suporte@hirebridge.com.br\"", "E-mail de suporte"),
                PlatformSetting.Create("dpo_email", "\"privacidade@hirebridge.com.br\"", "E-mail do DPO"),
                PlatformSetting.Create("signup_enabled", "true", "Permite novos cadastros"));
            await db.SaveChangesAsync(ct);
        }
    }
}
