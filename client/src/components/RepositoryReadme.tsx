import ReactMarkdown, { defaultUrlTransform } from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import type { FullReadme } from "../lib/api";
import { CodeBlock } from "./CodeBlock";

const readmeSchema = {
  ...defaultSchema,
  strip: [...(defaultSchema.strip ?? []), "embed", "iframe", "object", "style"],
};

function resolveReadmeUrl(value: string, key: string, readme: FullReadme) {
  const url = defaultUrlTransform(value);
  if (!url || /^[a-z][a-z\d+.-]*:/i.test(url)) return url;

  const base = key === "src" ? readme.downloadUrl : readme.htmlUrl;
  if (!base) return undefined;
  try {
    const fromRoot = url.startsWith("/") && !url.startsWith("//");
    const fileDepth = (readme.path || readme.name).split("/").length - 1;
    const resolved = fromRoot
      ? new URL(url.slice(1), new URL("../".repeat(fileDepth) || "./", base))
      : new URL(url, base);
    if (key === "href" && !url.startsWith("//") && resolved.hostname === "github.com" && resolved.pathname.endsWith("/")) {
      resolved.pathname = resolved.pathname.replace(/^(\/[^/]+\/[^/]+)\/blob\//, "$1/tree/");
    }
    return resolved.href;
  } catch {
    return undefined;
  }
}

export function RepositoryReadme({ readme }: { readme: FullReadme }) {
  return (
    <div className="markdown-body overflow-x-auto text-[15px] dark:text-zinc-200">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, [rehypeSanitize, readmeSchema], rehypeHighlight]}
        urlTransform={(url, key) => resolveReadmeUrl(url, key, readme)}
        components={{
          code: CodeBlock,
          pre: ({ children }) => <>{children}</>,
          img: ({ node: _node, ...props }) => (
            <img {...props} className="inline-block max-w-full align-middle" loading="lazy" referrerPolicy="no-referrer" />
          ),
        }}
      >
        {readme.content}
      </ReactMarkdown>
    </div>
  );
}
