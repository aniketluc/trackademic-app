import { createFileRoute } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'

export const Route = createFileRoute('/feedback')({
  component: FeedbackPage,
})

function FeedbackPage() {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#F9F9F8] dark:bg-zinc-950 p-4">
      <div className="max-w-md w-full space-y-8 text-center">
        <div className="space-y-2">
          <Button
            variant="ghost"
            asChild
            className="p-0 h-auto hover:bg-transparent text-zinc-500 hover:text-zinc-800 transition-colors"
          >
            <Link to="/">
              <ArrowLeft className="mr-2 size-3" />
              <span className="text-xs uppercase tracking-tighter">
                Back to Home
              </span>
            </Link>
          </Button>
          <h2 className="text-3xl font-serif font-medium pt-4">Feedback</h2>
          <p className="text-muted-foreground text-sm">
            We value your feedback. Please contact us at support@trackademic.com
          </p>
        </div>
      </div>
    </div>
  )
}
