import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, CheckCircle, Copy, KeyRound, RefreshCw, Shield } from "lucide-react";

type RotateResult = {
  newToken: string;
};

export default function AdminTokenSettings() {
  const { toast } = useToast();
  const [currentToken, setCurrentToken] = useState("");
  const [newToken, setNewToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const baseUrl = window.location.origin;
  const newEntryUrl = newToken ? `${baseUrl}/founder-entry?t=${newToken}` : null;

  const rotateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/internal/admin/rotate-token", { currentToken });
      return res.json() as Promise<RotateResult>;
    },
    onSuccess: (data) => {
      setNewToken(data.newToken);
      setCurrentToken("");
      toast({
        title: "Token rotated successfully",
        description: "Your old training link is immediately invalid. Copy your new link below.",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Rotation failed",
        description: err?.message || "The current token is incorrect or an error occurred.",
        variant: "destructive",
      });
    },
  });

  function handleCopy(text: string) {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({ title: "Copied to clipboard" });
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!currentToken.trim()) return;
    setNewToken(null);
    rotateMutation.mutate();
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="w-full max-w-xl space-y-6">
        <div className="flex items-center gap-3 mb-2">
          <Shield className="h-6 w-6 text-gray-700" />
          <h1 className="text-xl font-semibold text-gray-900">Training Access Token</h1>
        </div>
        <p className="text-sm text-gray-500 -mt-4">
          Rotate the token that protects the founder training entry link. The old link becomes invalid the moment you generate a new one.
        </p>

        {!newToken && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <KeyRound className="h-4 w-4" />
                Rotate token
              </CardTitle>
              <CardDescription>
                Enter your current token to authenticate, then generate a fresh one.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="current-token">Current token</Label>
                  <Input
                    id="current-token"
                    data-testid="input-current-token"
                    type="password"
                    placeholder="Paste your current token here"
                    value={currentToken}
                    onChange={(e) => setCurrentToken(e.target.value)}
                    autoComplete="off"
                    disabled={rotateMutation.isPending}
                  />
                </div>
                <div className="rounded-md bg-amber-50 border border-amber-200 p-3 flex gap-2 text-sm text-amber-800">
                  <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>
                    The current training link will stop working immediately. Make sure you save the new link before sharing it.
                  </span>
                </div>
                <Button
                  data-testid="button-rotate-token"
                  type="submit"
                  className="w-full"
                  disabled={!currentToken.trim() || rotateMutation.isPending}
                >
                  {rotateMutation.isPending ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Rotating…
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Generate new token
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {newToken && newEntryUrl && (
          <Card className="border-green-200 bg-green-50">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2 text-green-800">
                <CheckCircle className="h-4 w-4" />
                New token generated
              </CardTitle>
              <CardDescription className="text-green-700">
                Copy the link below and share it with your training participants. The previous link is now invalid.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-green-900">New training entry URL</Label>
                <div className="flex gap-2">
                  <Input
                    data-testid="text-new-entry-url"
                    value={newEntryUrl}
                    readOnly
                    className="font-mono text-xs bg-white border-green-300 text-green-900"
                  />
                  <Button
                    data-testid="button-copy-url"
                    variant="outline"
                    size="icon"
                    onClick={() => handleCopy(newEntryUrl)}
                    className="shrink-0 border-green-300 text-green-800 hover:bg-green-100"
                  >
                    {copied ? <CheckCircle className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-green-900">Raw token (for reference)</Label>
                <div className="flex gap-2">
                  <Input
                    data-testid="text-new-token"
                    value={newToken}
                    readOnly
                    className="font-mono text-xs bg-white border-green-300 text-green-900"
                  />
                  <Button
                    data-testid="button-copy-token"
                    variant="outline"
                    size="icon"
                    onClick={() => handleCopy(newToken)}
                    className="shrink-0 border-green-300 text-green-800 hover:bg-green-100"
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <Button
                data-testid="button-rotate-again"
                variant="outline"
                className="w-full"
                onClick={() => setNewToken(null)}
              >
                Rotate again
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
