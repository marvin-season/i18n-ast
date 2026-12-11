"use client";

import {
  cloneElement,
  createElement,
  Fragment,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import { useTranslation } from "react-i18next";
import {
  messageId,
  placeholderPattern,
  validateTranslation,
} from "./message.ts";
import { parseRichMessage, type RichPart } from "./rich-message.ts";

function renderValue(value: ReactNode) {
  return typeof value === "boolean" ? String(value) : (value ?? "");
}

export function TransValue({ value }: { name: string; value: ReactNode }) {
  return renderValue(value);
}

export function transValue(name: string, value: ReactNode) {
  return <TransValue name={name} value={value} />;
}

export function Trans({
  children,
  meaning,
}: {
  children: ReactNode;
  meaning?: string;
}) {
  const { t } = useTranslation();
  const elements: ReactElement<{ children?: ReactNode }>[] = [];
  const values = new Map<string, ReactNode>();

  function serialize(node: ReactNode): string {
    if (Array.isArray(node)) return node.map(serialize).join("");
    if (typeof node === "string") return node;
    if (
      isValidElement<{ name: string; value: ReactNode }>(node) &&
      node.type === TransValue
    ) {
      values.set(node.props.name, node.props.value);
      return `{{${node.props.name}}}`;
    }
    if (!isValidElement<{ children?: ReactNode }>(node)) return "";
    const index = elements.push(node) - 1;
    const children = serialize(node.props.children);
    return children ? `<${index}>${children}</${index}>` : `<${index}/>`;
  }

  function render(parts: RichPart[]): ReactNode[] {
    return parts.map((part) => {
      if (typeof part === "string") {
        return part.split(placeholderPattern).map((text, index) => {
          if (index % 2 === 0) return text;
          const value = values.get(text);
          return isValidElement(value)
            ? createElement(Fragment, { key: index }, value)
            : renderValue(value);
        });
      }
      const element = elements[part.index];
      const props = { key: part.index };
      return part.children
        ? cloneElement(element, props, render(part.children))
        : cloneElement(element, props);
    });
  }

  const source = serialize(children);
  const translation = t(messageId(source, meaning), {
    defaultValue: source,
    nest: false,
    skipInterpolation: true,
  });
  if (translation && translation !== source) {
    try {
      validateTranslation(source, translation);
      const { parts, tags } = parseRichMessage(translation);
      if (tags.size === elements.length) return render(parts);
    } catch {
      // An invalid resource can still fall back to the source JSX.
    }
  }
  return render(parseRichMessage(source).parts);
}
