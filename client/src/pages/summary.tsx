import { Link, useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { FileText, CheckCircle2, Copy, Check } from "lucide-react";
import { motion } from "framer-motion";
import { useState, useCallback, useEffect } from "react";
import { getTranscript, clearTranscript } from "@/lib/transcript-store";
import type { Message } from "@shared/schema";
import { buildUrl, api } from "@shared/routes";

export default function Summary() {
  const params = useParams();
  const id = Number(params.id);
  const [transcript, setTranscript] = useState<Message[]>([]);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = getTranscript();
    if (stored && stored.length > 0) {
      setTranscript(stored);
      clearTranscript();
      setLoading(false);
    } else if (id && !isNaN(id)) {
      const VORTEX_API_BASE_URL = import.meta.env.VITE_VORTEX_API_BASE_URL || "";
      const OSCAR_UI_SHARED_KEY = import.meta.env.VITE_OSCAR_UI_SHARED_KEY || "";
      const url = buildUrl(api.conversations.get.path, { id });
      fetch(`${VORTEX_API_BASE_URL}${url}`, { 
        headers: {
          "Content-Type": "application/json",
          "X-OSCAR-UI-KEY": OSCAR_UI_SHARED_KEY,
        },
      })
        .then((res) => {
          if (res.ok) return res.json();
          throw new Error("not found");
        })
        .then((data) => {
          if (data?.messages) {
            setTranscript(data.messages);
          }
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [id]);

  const handleCopyTranscript = useCallback(() => {
    if (!transcript.length) return;

    const text = transcript
      .map((msg) => `${msg.role === "user" ? "You" : "Oscar"}: ${msg.content}`)
      .join("\n\n");

    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  }, [transcript]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-12 px-4 sm:px-8 flex flex-col items-center">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-2xl w-full space-y-8"
      >
        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4 text-primary">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-bold font-display text-foreground" data-testid="text-diagnostic-complete">Diagnostic Complete</h1>
          <p className="text-muted-foreground text-sm">Your session has ended. Nothing has been shared or forwarded.</p>
        </div>

        <Card className="border-border/50 shadow-lg shadow-black/5 overflow-hidden">
          <CardHeader className="bg-secondary/20 border-b border-border/50 pb-6">
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              Session Transcript
            </CardTitle>
            <CardDescription>
              A record of your exploratory session with Oscar. Copy or save it now if you want to retain it.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="max-h-[400px] overflow-y-auto p-6 bg-background space-y-4">
              {transcript.map((msg, index) => (
                <div key={msg.id || index} className="flex flex-col gap-1" data-testid={`message-entry-${msg.id || index}`}>
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {msg.role === 'user' ? 'You' : 'Oscar'}
                  </span>
                  <p className="text-sm text-foreground/80 leading-relaxed whitespace-pre-line">
                    {msg.content}
                  </p>
                </div>
              ))}
              {transcript.length === 0 && (
                <p className="text-sm text-muted-foreground italic text-center py-8">
                  No transcript available.
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50 shadow-sm overflow-hidden">
          <CardContent className="p-6">
            <p className="text-sm text-foreground/70 leading-relaxed">
              This summary exists for you. Nothing happens unless you decide. 
              Choosing whether to involve another person — and what they see — is a human decision.
              This conversation is retained so it can be revisited later if you choose. Nothing is shared, forwarded, or acted on automatically.
            </p>
          </CardContent>
        </Card>

        <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4 flex-wrap">
          <Button
            variant="outline"
            size="lg"
            className="w-full sm:w-auto gap-2"
            onClick={handleCopyTranscript}
            disabled={transcript.length === 0}
            data-testid="button-copy-transcript"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Copy Transcript
              </>
            )}
          </Button>
          <Link href="/">
            <Button variant="ghost" size="lg" className="w-full sm:w-auto" data-testid="button-return-home">
              Return Home
            </Button>
          </Link>
        </div>

        <p className="text-center text-xs text-muted-foreground/50 max-w-md mx-auto">
          If you wish to retain this transcript, please copy or save it before leaving this page.
        </p>
      </motion.div>
    </div>
  );
}
