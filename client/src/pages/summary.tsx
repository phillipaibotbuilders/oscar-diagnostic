import { useParams, Link } from "wouter";
import { useConversation } from "@/hooks/use-chat";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { FileText, ArrowRight, CheckCircle2, MessageSquare } from "lucide-react";
import { motion } from "framer-motion";

export default function Summary() {
  const params = useParams();
  const id = Number(params.id);
  const { data: conversation, isLoading } = useConversation(id);

  if (isLoading) return null;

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
          <h1 className="text-3xl font-bold font-display text-foreground">Diagnostic Complete</h1>
          <p className="text-muted-foreground">Session ID: #{id.toString().padStart(6, '0')}</p>
        </div>

        <Card className="border-border/50 shadow-lg shadow-black/5 overflow-hidden">
          <CardHeader className="bg-secondary/20 border-b border-border/50 pb-6">
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              Informational Diagnostic Summary
            </CardTitle>
            <CardDescription>
              A record of your exploratory session with Oscar.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {/* Transcript Preview */}
            <div className="max-h-[300px] overflow-y-auto p-6 bg-white space-y-4">
              {conversation?.messages?.map((msg) => (
                <div key={msg.id} className="flex flex-col gap-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {msg.role === 'user' ? 'You' : 'Oscar'}
                  </span>
                  <p className="text-sm text-foreground/80 leading-relaxed">
                    {msg.content}
                  </p>
                </div>
              ))}
              {!conversation?.messages?.length && (
                <p className="text-sm text-muted-foreground italic text-center py-8">
                  No transcript available.
                </p>
              )}
            </div>
            
            <Separator />
            
            {/* MANDATORY CLOSING TEXT */}
            <div className="p-8 bg-secondary/10">
              <div className="bg-white border border-primary/10 rounded-xl p-6 shadow-sm">
                <p className="text-foreground leading-relaxed font-medium">
                  Based on what you’ve shared, further intervention <span className="italic text-primary">may</span> be justified — but it isn’t required.
                </p>
                <p className="mt-4 text-foreground leading-relaxed">
                  If you want to think this through with a human, you can choose to speak directly with Phil.
                </p>
                <p className="mt-4 text-foreground leading-relaxed">
                  That decision is entirely yours.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
           <Link href="/">
            <Button variant="outline" size="lg" className="w-full sm:w-auto">
              Return Home
            </Button>
          </Link>
          <Button size="lg" className="w-full sm:w-auto gap-2" onClick={() => window.print()}>
            <ArrowRight className="w-4 h-4" />
            Save Summary PDF
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
