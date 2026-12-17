using HireBridge.Worker;

var builder = Host.CreateApplicationBuilder(args);

builder.Services.AddHostedService<WorkerPlaceholder>();

var host = builder.Build();

host.Run();
