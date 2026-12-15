import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/** react-markdown does not render raw HTML and strips unsafe URL schemes by default. */
export function Markdown({ children }: { children: string }) {
  // The first sentence is the answer. Set it larger unless the model wrote a long paragraph.
  const lead = children.trimStart().split("\n")[0].length <= 140;
  return (
    <div className={lead ? "md md--lead" : "md"}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
          table: ({ children }) => (
            <div className="overflow-x-auto">
              <table>{children}</table>
            </div>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
