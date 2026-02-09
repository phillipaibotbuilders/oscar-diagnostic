import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md shadow-xl border-border/50">
        <CardContent className="pt-6">
          <div className="flex mb-4 gap-2 text-destructive items-center justify-center">
            <AlertCircle className="h-8 w-8" />
            <h1 className="text-2xl font-bold font-display text-foreground">404 Page Not Found</h1>
          </div>

          <p className="mt-4 text-center text-muted-foreground">
            The diagnostic session you requested could not be found.
          </p>

          <div className="mt-8 flex justify-center">
            <Link href="/">
              <Button size="lg" className="w-full sm:w-auto">
                Return to Start
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
