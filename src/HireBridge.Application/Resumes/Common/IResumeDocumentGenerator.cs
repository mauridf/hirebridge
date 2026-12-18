namespace HireBridge.Application.Resumes.Common;

public interface IResumeDocumentGenerator
{
    byte[] GeneratePdf(ResumeContent content, string template);
    byte[] GenerateDocx(ResumeContent content, string template);
}
