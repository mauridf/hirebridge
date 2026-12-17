import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { PublicLayout } from "@/components/layout/public-layout";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";

export default function DesignSystemPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-5xl space-y-12 px-4 py-12 sm:px-6 lg:px-8">
        <div className="space-y-2">
          <h1 className="font-headline text-display-md text-navy-900">
            Design System
          </h1>
          <p className="font-body text-body-lg text-ink-500">
            Componentes base do HireBridge (shadcn/ui + tokens de marca).
          </p>
        </div>

        <section className="space-y-4">
          <h2 className="font-headline text-headline-md text-navy-900">
            Botões
          </h2>
          <div className="flex flex-wrap gap-3">
            <Button>Primário</Button>
            <Button variant="secondary">Secundário</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="destructive">Destrutivo</Button>
            <Button variant="link">Link</Button>
            <Button disabled>Desabilitado</Button>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-headline text-headline-md text-navy-900">
            Formulários
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Nome</Label>
              <Input id="name" placeholder="Seu nome" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" type="email" placeholder="voce@exemplo.com" />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="bio">Resumo</Label>
              <Textarea id="bio" placeholder="Conte sobre você..." rows={3} />
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox id="terms" />
              <Label htmlFor="terms">Aceito os termos</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Switch id="notifications" />
              <Label htmlFor="notifications">Receber notificações</Label>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-headline text-headline-md text-navy-900">
            Badges
          </h2>
          <div className="flex flex-wrap gap-2">
            <Badge>Default</Badge>
            <Badge variant="secondary">Secundário</Badge>
            <Badge variant="outline">Outline</Badge>
            <Badge variant="destructive">Destrutivo</Badge>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-headline text-headline-md text-navy-900">Cards</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Vaga publicada</CardTitle>
                <CardDescription>
                  Desenvolvedor Backend .NET · São Paulo · Híbrido
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="font-body text-body-sm text-ink-500">
                  87 candidaturas · 12 em triagem · 3 entrevistas
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Score ATS</CardTitle>
                <CardDescription>Currículo para Backend .NET</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <Progress value={84} />
                <p className="font-body text-body-sm text-ink-500">
                  84/100 · Excelente
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-headline text-headline-md text-navy-900">Tabs</h2>
          <Tabs defaultValue="overview">
            <TabsList>
              <TabsTrigger value="overview">Visão geral</TabsTrigger>
              <TabsTrigger value="candidates">Candidatos</TabsTrigger>
              <TabsTrigger value="analytics">Analytics</TabsTrigger>
            </TabsList>
            <TabsContent value="overview" className="pt-4">
              <p className="font-body text-body-sm text-ink-500">
                Conteúdo da visão geral.
              </p>
            </TabsContent>
            <TabsContent value="candidates" className="pt-4">
              <p className="font-body text-body-sm text-ink-500">
                Lista de candidatos.
              </p>
            </TabsContent>
            <TabsContent value="analytics" className="pt-4">
              <p className="font-body text-body-sm text-ink-500">
                Métricas e gráficos.
              </p>
            </TabsContent>
          </Tabs>
        </section>

        <section className="space-y-4">
          <h2 className="font-headline text-headline-md text-navy-900">
            Alerts
          </h2>
          <div className="space-y-3">
            <Alert>
              <Info className="h-4 w-4" />
              <AlertTitle>Informação</AlertTitle>
              <AlertDescription>
                Sua vaga foi publicada com sucesso.
              </AlertDescription>
            </Alert>
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Erro</AlertTitle>
              <AlertDescription>
                Não foi possível salvar. Tente novamente.
              </AlertDescription>
            </Alert>
            <Alert>
              <CheckCircle2 className="h-4 w-4 text-success" />
              <AlertTitle>Sucesso</AlertTitle>
              <AlertDescription>
                Currículo gerado e disponível para download.
              </AlertDescription>
            </Alert>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-headline text-headline-md text-navy-900">
            Loading
          </h2>
          <div className="space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-10 w-32" />
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}