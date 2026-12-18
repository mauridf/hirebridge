using HireBridge.Application.Resumes.Common;

namespace HireBridge.Infrastructure.Documents;

public sealed class ResumeDocumentGenerator : IResumeDocumentGenerator
{
    private readonly QuestPdfResumeRenderer _pdfRenderer = new();
    private readonly OpenXmlResumeRenderer _docxRenderer = new();

    public byte[] GeneratePdf(ResumeContent content, string template) => _pdfRenderer.Render(content, template);
    public byte[] GenerateDocx(ResumeContent content, string template) => _docxRenderer.Render(content, template);
}
