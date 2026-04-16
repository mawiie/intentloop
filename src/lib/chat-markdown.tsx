import { Fragment } from "react";
import type { ReactNode } from "react";

type InlineToken =
  | { type: "text"; value: string }
  | { type: "strong"; value: string }
  | { type: "em"; value: string }
  | { type: "code"; value: string };

const inlinePattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;

function parseInlineMarkdown(text: string) {
  const parts = text.split(inlinePattern).filter(Boolean);

  return parts.map<InlineToken>((part) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return {
        type: "strong",
        value: part.slice(2, -2)
      };
    }

    if (part.startsWith("*") && part.endsWith("*")) {
      return {
        type: "em",
        value: part.slice(1, -1)
      };
    }

    if (part.startsWith("`") && part.endsWith("`")) {
      return {
        type: "code",
        value: part.slice(1, -1)
      };
    }

    return {
      type: "text",
      value: part
    };
  });
}

function renderInline(tokens: InlineToken[]) {
  return tokens.map((token, index) => {
    const key = `${token.type}_${index}_${token.value.slice(0, 12)}`;

    switch (token.type) {
      case "strong":
        return <strong key={key}>{token.value}</strong>;
      case "em":
        return <em key={key}>{token.value}</em>;
      case "code":
        return <code key={key}>{token.value}</code>;
      case "text":
      default:
        return <Fragment key={key}>{token.value}</Fragment>;
    }
  });
}

export function renderChatMarkdown(content: string): ReactNode {
  const paragraphs = content
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  if (!paragraphs.length) {
    return content;
  }

  return paragraphs.map((paragraph, paragraphIndex) => {
    const lines = paragraph.split("\n");

    return (
      <p key={`paragraph_${paragraphIndex}`}>
        {lines.map((line, lineIndex) => (
          <Fragment key={`line_${paragraphIndex}_${lineIndex}`}>
            {lineIndex > 0 ? <br /> : null}
            {renderInline(parseInlineMarkdown(line))}
          </Fragment>
        ))}
      </p>
    );
  });
}
