using HireBridge.Application.Notify.Abstractions;

namespace HireBridge.Application.Notify.Common;

/// <summary>
/// Templates de e-mail (pt-BR). Alinhado ao RF-NTF-002 e MASTER_SPECIFICATION seção 26.
/// </summary>
public static class EmailTemplates
{
    public static EmailTemplate Welcome(string fullName, string verifyUrl) => new(
        "Bem-vindo ao HireBridge",
        $"<p>Olá, {fullName}!</p><p>Sua conta foi criada. Clique para verificar seu e-mail: <a href='{verifyUrl}'>Verificar e-mail</a></p>",
        $"Olá, {fullName}! Verifique seu e-mail: {verifyUrl}");

    public static EmailTemplate ApplicationReceived(string candidateName, string jobTitle, string companyName) => new(
        "Candidatura recebida",
        $"<p>Olá, {candidateName}!</p><p>Sua candidatura para <strong>{jobTitle}</strong> na <strong>{companyName}</strong> foi recebida.</p>",
        $"Sua candidatura para {jobTitle} na {companyName} foi recebida.");

    public static EmailTemplate ApplicationStageChanged(string candidateName, string jobTitle, string stageName) => new(
        "Atualização na sua candidatura",
        $"<p>Olá, {candidateName}!</p><p>Sua candidatura para <strong>{jobTitle}</strong> avançou para a etapa <strong>{stageName}</strong>.</p>",
        $"Sua candidatura para {jobTitle} avançou para {stageName}.");

    public static EmailTemplate ApplicationRejected(string candidateName, string jobTitle, string companyName) => new(
        "Retorno sobre sua candidatura",
        $"<p>Olá, {candidateName}!</p><p>Agradecemos o interesse em <strong>{jobTitle}</strong> na <strong>{companyName}</strong>. Neste momento, seguimos com outros candidatos.</p>",
        $"Obrigado pelo interesse em {jobTitle} na {companyName}.");

    public static EmailTemplate InterviewScheduled(string candidateName, string jobTitle, DateTime scheduledAt, string? meetingUrl) => new(
        "Entrevista agendada",
        $"<p>Olá, {candidateName}!</p><p>Sua entrevista para <strong>{jobTitle}</strong> foi agendada para <strong>{scheduledAt:dd/MM/yyyy HH:mm}</strong>.</p>" +
        (string.IsNullOrWhiteSpace(meetingUrl) ? "" : $"<p><a href='{meetingUrl}'>Entrar na sala</a></p>"),
        $"Entrevista agendada para {scheduledAt:dd/MM/yyyy HH:mm}.");

    public static EmailTemplate OfferSent(string candidateName, string jobTitle, string companyName, DateTime expiresAt) => new(
        "Você recebeu uma proposta",
        $"<p>Olá, {candidateName}!</p><p>Você recebeu uma proposta para <strong>{jobTitle}</strong> na <strong>{companyName}</strong>. A proposta expira em <strong>{expiresAt:dd/MM/yyyy}</strong>.</p><p>Acesse o HireBridge para revisar e responder.</p>",
        $"Proposta para {jobTitle} na {companyName}. Expira em {expiresAt:dd/MM/yyyy}.");

    public static EmailTemplate PasswordReset(string fullName, string resetUrl) => new(
        "Redefinição de senha",
        $"<p>Olá, {fullName}!</p><p>Clique para redefinir sua senha: <a href='{resetUrl}'>Redefinir senha</a>. O link expira em 30 minutos.</p>",
        $"Redefina sua senha: {resetUrl}");

    public static EmailTemplate Invitation(string companyName, string role, string acceptUrl) => new(
        $"Convite para {companyName}",
        $"<p>Você foi convidado para atuar como <strong>{role}</strong> na <strong>{companyName}</strong>.</p><p><a href='{acceptUrl}'>Aceitar convite</a></p>",
        $"Aceite o convite para {companyName}: {acceptUrl}");
}

public sealed record EmailTemplate(string Subject, string HtmlBody, string TextBody);

public static class EmailTemplateExtensions
{
    public static EmailTemplateMessage ToEmailTemplate(this EmailTemplate template, string templateName = "generic")
        => new(template.Subject, template.HtmlBody, template.TextBody, templateName);
}
