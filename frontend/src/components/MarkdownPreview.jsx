import { Fragment } from "react";

function renderInline(text, keyPrefix) {
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|~~[^~]+~~|\*[^*]+\*|_[^_]+_|\[[^\]]+\]\([^)]+\))/g;
  const parts = String(text).split(pattern);

  return parts.map((part, index) => {
    const key = `${keyPrefix}-${index}`;

    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={key} className="rounded-md bg-base-content/10 px-1.5 py-0.5 font-mono text-[0.9em] text-primary">{part.slice(1, -1)}</code>;
    }
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={key} className="font-semibold text-base-content">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("~~") && part.endsWith("~~")) {
      return <del key={key} className="text-base-content/60">{part.slice(2, -2)}</del>;
    }
    if ((part.startsWith("*") && part.endsWith("*")) || (part.startsWith("_") && part.endsWith("_"))) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }

    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      const href = link[2].trim();
      if (/^(https?:\/\/|mailto:)/i.test(href)) {
        return <a key={key} href={href} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">{link[1]}</a>;
      }
      return <Fragment key={key}>{link[1]}</Fragment>;
    }

    return <Fragment key={key}>{part}</Fragment>;
  });
}

function parseBlocks(markdown) {
  const lines = String(markdown || "").replace(/\r\n?/g, "\n").split("\n");
  const blocks = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) {
      index += 1;
      continue;
    }

    if (line.trim().startsWith("```")) {
      const language = line.trim().slice(3).trim();
      index += 1;
      const code = [];
      while (index < lines.length && !lines[index].trim().startsWith("```")) {
        code.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) index += 1;
      blocks.push({ type: "code", language, text: code.join("\n") });
      continue;
    }

    const heading = line.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      blocks.push({ type: "heading", level: heading[1].length, text: heading[2] });
      index += 1;
      continue;
    }

    if (/^\s*(---+|\*\*\*+)\s*$/.test(line)) {
      blocks.push({ type: "rule" });
      index += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quote = [];
      while (index < lines.length && /^>\s?/.test(lines[index])) {
        quote.push(lines[index].replace(/^>\s?/, ""));
        index += 1;
      }
      blocks.push({ type: "quote", text: quote.join("\n") });
      continue;
    }

    const unordered = line.match(/^\s*[-*+]\s+(.+)$/);
    const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (unordered || ordered) {
      const listType = unordered ? "unordered" : "ordered";
      const items = [];
      while (index < lines.length) {
        const match = listType === "unordered"
          ? lines[index].match(/^\s*[-*+]\s+(.+)$/)
          : lines[index].match(/^\s*\d+[.)]\s+(.+)$/);
        if (!match) break;
        const task = match[1].match(/^\[([ xX])\]\s+(.*)$/);
        items.push(task
          ? { text: task[2], checked: task[1].toLowerCase() === "x" }
          : { text: match[1], checked: null });
        index += 1;
      }
      blocks.push({ type: "list", listType, items });
      continue;
    }

    const paragraph = [line];
    index += 1;
    while (index < lines.length && lines[index].trim() &&
      !/^(#{1,4})\s+/.test(lines[index]) &&
      !/^\s*(---+|\*\*\*+)\s*$/.test(lines[index]) &&
      !/^>\s?/.test(lines[index]) &&
      !/^\s*[-*+]\s+/.test(lines[index]) &&
      !/^\s*\d+[.)]\s+/.test(lines[index]) &&
      !lines[index].trim().startsWith("```")) {
      paragraph.push(lines[index]);
      index += 1;
    }
    blocks.push({ type: "paragraph", text: paragraph.join("\n") });
  }

  return blocks;
}

const MarkdownPreview = ({ content }) => {
  const blocks = parseBlocks(content);

  if (!String(content || "").trim()) {
    return <p className="text-sm italic text-base-content/40">Nothing to preview yet.</p>;
  }

  return (
    <div className="markdown-preview space-y-4 break-words text-sm leading-7 text-base-content/80">
      {blocks.map((block, index) => {
        const key = `block-${index}`;
        const inline = renderInline(block.text || "", key);

        if (block.type === "heading") {
          const classes = "font-semibold tracking-tight text-base-content " +
            (block.level === 1 ? "text-2xl" : block.level === 2 ? "text-xl" : "text-lg");
          const Tag = `h${block.level + 1}`;
          return <Tag key={key} className={classes}>{inline}</Tag>;
        }
        if (block.type === "code") {
          return <pre key={key} className="overflow-x-auto rounded-xl border border-base-content/10 bg-base-200/70 p-4 font-mono text-xs leading-6 text-base-content"><code>{block.text}</code></pre>;
        }
        if (block.type === "quote") {
          return <blockquote key={key} className="border-l-2 border-primary/60 pl-4 text-base-content/65">{renderInline(block.text, key)}</blockquote>;
        }
        if (block.type === "rule") return <hr key={key} className="border-base-content/10" />;
        if (block.type === "list") {
          const Tag = block.listType === "ordered" ? "ol" : "ul";
          return (
            <Tag key={key} className={block.listType === "ordered" ? "list-decimal space-y-1 pl-6" : "list-disc space-y-1 pl-6"}>
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>
                  {item.checked === null ? renderInline(item.text, `${key}-${itemIndex}`) : (
                    <span className="inline-flex items-start gap-2">
                      <input type="checkbox" checked={item.checked} readOnly aria-label={item.checked ? "Completed task" : "Incomplete task"} className="checkbox checkbox-xs mt-1" />
                      <span>{renderInline(item.text, `${key}-${itemIndex}`)}</span>
                    </span>
                  )}
                </li>
              ))}
            </Tag>
          );
        }
        return <p key={key} className="whitespace-pre-wrap">{inline}</p>;
      })}
    </div>
  );
};

export default MarkdownPreview;
