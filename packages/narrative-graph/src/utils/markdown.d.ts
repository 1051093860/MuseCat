export type ParsedReference = {
    refKind: string;
    refId: string;
    label: string;
    syntax: string;
    occurrenceIndex: number;
    contextExcerpt: string;
};
export declare function markdownToPlainText(markdown: string): string;
export declare function contentHash(markdown: string): string;
export declare function parseMarkdownReferences(markdown: string): ParsedReference[];
