"use strict";

import powerbi from "powerbi-visuals-api";
import { color as d3Color, select, Selection } from "d3";
import {
    sankey,
    sankeyCenter,
    sankeyJustify,
    sankeyLeft,
    sankeyRight,
    SankeyGraph,
    SankeyLayout,
    SankeyLink,
    SankeyNode
} from "d3-sankey";
import { FormattingSettingsService } from "powerbi-visuals-utils-formattingmodel";
import "./../style/visual.less";

import DataView = powerbi.DataView;
import DataViewCategorical = powerbi.DataViewCategorical;
import DataViewCategoryColumn = powerbi.DataViewCategoryColumn;
import VisualConstructorOptions = powerbi.extensibility.visual.VisualConstructorOptions;
import VisualUpdateOptions = powerbi.extensibility.visual.VisualUpdateOptions;
import IVisual = powerbi.extensibility.visual.IVisual;
import IVisualHost = powerbi.extensibility.visual.IVisualHost;

import { VisualFormattingSettingsModel } from "./settings";

type NodeAlignmentMode = "left" | "center" | "right" | "justify";
type LabelPositionMode = "outside" | "inside";

interface SankeyNodeDatum {
    id: string;
    name: string;
    color: string;
    order: number;
    layer?: string;
    layerIndex?: number;
}

interface SankeyLinkDatum {
    source: string;
    target: string;
    value: number;
    key: string;
    sourceLayer?: string;
    targetLayer?: string;
}

interface ExtractedSankeyData {
    links: SankeyLinkDatum[];
    layerSequence: string[];
}

interface ChartBounds {
    x0: number;
    x1: number;
    y0: number;
    y1: number;
}

interface SankeyChartSettings {
    nodeWidth: number;
    nodeSpacing: number;
    columnSpacing: number;
    canvasInset: number;
    marginTop: number;
    marginRight: number;
    marginBottom: number;
    marginLeft: number;
    nodeAlignment: NodeAlignmentMode;
    enableLayering: boolean;
    minNodeHeight: number;
    nodeCornerRadius: number;
    nodeOpacity: number;
    nodeBorderWidth: number;
    nodeBorderOpacity: number;
    useSingleNodeColor: boolean;
    singleNodeColor: string;
    linkOpacity: number;
    useBezier: boolean;
    linkCurvature: number;
    ribbonScale: number;
    minRibbonHeight: number;
    useSingleLinkColor: boolean;
    singleLinkColor: string;
    colorByTarget: boolean;
    showNodeLabels: boolean;
    labelFontFamily: string;
    labelFontSize: number;
    labelPosition: LabelPositionMode;
    decimalPlaces: number;
    valuePrefix: string;
    valueSuffix: string;
    labelOffset: number;
    labelCornerRadius: number;
    labelPaddingX: number;
    labelPaddingY: number;
    showLabelBackground: boolean;
    labelBackgroundOpacity: number;
    labelTextColor: string;
    backgroundColor: string;
    maxLabelWidth: number;
    labelColumnReserve: number;
}

export class Visual implements IVisual {
    private target: HTMLElement;
    private host: IVisualHost;
    private root: Selection<HTMLDivElement, unknown, null, undefined>;
    private svg: Selection<SVGSVGElement, unknown, null, undefined>;
    private chartGroup: Selection<SVGGElement, unknown, null, undefined>;
    private linkGroup: Selection<SVGGElement, unknown, null, undefined>;
    private nodeGroup: Selection<SVGGElement, unknown, null, undefined>;
    private labelGroup: Selection<SVGGElement, unknown, null, undefined>;
    private emptyState: Selection<HTMLDivElement, unknown, null, undefined>;
    private formattingSettings: VisualFormattingSettingsModel;
    private formattingSettingsService: FormattingSettingsService;

    constructor(options: VisualConstructorOptions) {
        this.host = options.host;
        this.formattingSettingsService = new FormattingSettingsService();
        this.formattingSettings = new VisualFormattingSettingsModel();
        this.target = options.element;

        this.root = select(this.target).append("div").attr("class", "sankey-root");
        this.svg = this.root.append("svg").attr("class", "sankey-svg");
        this.chartGroup = this.svg.append("g").attr("class", "sankey-chart");
        this.linkGroup = this.chartGroup.append("g").attr("class", "sankey-links");
        this.nodeGroup = this.chartGroup.append("g").attr("class", "sankey-nodes");
        this.labelGroup = this.chartGroup.append("g").attr("class", "sankey-labels");
        this.emptyState = this.root
            .append("div")
            .attr("class", "sankey-empty")
            .text("Add Source, Target, and Value fields to render the Sankey chart.");
    }

    public update(options: VisualUpdateOptions): void {
        const dataView = options.dataViews?.[0];
        if (dataView) {
            this.formattingSettings = this.formattingSettingsService.populateFormattingSettingsModel(
                VisualFormattingSettingsModel,
                dataView
            );
        }

        const settings = this.getChartSettings();
        const width = Math.max(1, options.viewport.width);
        const height = Math.max(1, options.viewport.height);

        this.root
            .style("width", `${width}px`)
            .style("height", `${height}px`)
            .style("background", settings.backgroundColor);
        this.svg.attr("width", width).attr("height", height);

        const extracted = this.extractData(dataView);
        if (extracted.links.length === 0) {
            this.clearChart();
            this.emptyState.style("display", "flex");
            return;
        }

        const graph = this.buildGraph(extracted, width, height, settings);
        if (!graph) {
            this.clearChart();
            this.emptyState.style("display", "flex");
            return;
        }

        this.emptyState.style("display", "none");
        this.renderLinks(graph, settings);
        this.renderNodes(graph, settings);
        this.renderLabels(graph, settings);
    }

    public getFormattingModel(): powerbi.visuals.FormattingModel {
        return this.formattingSettingsService.buildFormattingModel(this.formattingSettings);
    }

    private clearChart(): void {
        this.linkGroup.selectAll("*").remove();
        this.nodeGroup.selectAll("*").remove();
        this.labelGroup.selectAll("*").remove();
    }

    private extractData(dataView?: DataView): ExtractedSankeyData {
        const empty: ExtractedSankeyData = { links: [], layerSequence: [] };
        const categorical: DataViewCategorical | undefined = dataView?.categorical;
        const categories = categorical?.categories;
        const values = categorical?.values;

        if (!categories || categories.length === 0 || !values || values.length === 0) {
            return empty;
        }

        const sourceCategory = this.getCategoryByRole(categories, "source");
        const targetCategory = this.getCategoryByRole(categories, "target");
        const sourceLayerCategory = this.getCategoryByRole(categories, "sourceLayer");
        const targetLayerCategory = this.getCategoryByRole(categories, "targetLayer");
        const valueColumn = values.find((column) => Boolean(column.source.roles?.value));

        if (!sourceCategory || !targetCategory || !valueColumn) {
            return empty;
        }

        const lengths = [
            sourceCategory.values.length,
            targetCategory.values.length,
            valueColumn.values.length
        ];

        if (sourceLayerCategory) {
            lengths.push(sourceLayerCategory.values.length);
        }
        if (targetLayerCategory) {
            lengths.push(targetLayerCategory.values.length);
        }

        const rowCount = Math.min(...lengths);
        const aggregate = new Map<string, SankeyLinkDatum>();
        const layerSeen = new Set<string>();
        const layerSequence: string[] = [];

        for (let index = 0; index < rowCount; index++) {
            const source = this.toRequiredText(sourceCategory.values[index]);
            const target = this.toRequiredText(targetCategory.values[index]);
            const value = Number(valueColumn.values[index]);
            const sourceLayer = this.toOptionalText(sourceLayerCategory?.values[index]);
            const targetLayer = this.toOptionalText(targetLayerCategory?.values[index]);

            if (!source || !target || !Number.isFinite(value) || value <= 0) {
                continue;
            }

            if (sourceLayer && !layerSeen.has(sourceLayer)) {
                layerSeen.add(sourceLayer);
                layerSequence.push(sourceLayer);
            }
            if (targetLayer && !layerSeen.has(targetLayer)) {
                layerSeen.add(targetLayer);
                layerSequence.push(targetLayer);
            }

            const key = `${source}|||${target}|||${sourceLayer ?? ""}|||${targetLayer ?? ""}`;
            const existing = aggregate.get(key);
            if (existing) {
                existing.value += value;
                continue;
            }

            aggregate.set(key, { source, target, value, key, sourceLayer, targetLayer });
        }

        return { links: Array.from(aggregate.values()), layerSequence };
    }

    private buildGraph(
        extracted: ExtractedSankeyData,
        width: number,
        height: number,
        settings: SankeyChartSettings
    ): SankeyGraph<SankeyNodeDatum, SankeyLinkDatum> | null {
        const bounds = this.getChartBounds(width, height, settings);
        if (!bounds) {
            return null;
        }

        type NodeMeta = { order: number; layerCounts: Map<string, number> };
        const nodeMetaById = new Map<string, NodeMeta>();
        let orderIndex = 0;

        const ensureMeta = (id: string): NodeMeta => {
            let meta = nodeMetaById.get(id);
            if (!meta) {
                meta = { order: orderIndex++, layerCounts: new Map<string, number>() };
                nodeMetaById.set(id, meta);
            }
            return meta;
        };

        extracted.links.forEach((link) => {
            const sourceMeta = ensureMeta(link.source);
            const targetMeta = ensureMeta(link.target);
            if (link.sourceLayer) {
                sourceMeta.layerCounts.set(link.sourceLayer, (sourceMeta.layerCounts.get(link.sourceLayer) ?? 0) + 1);
            }
            if (link.targetLayer) {
                targetMeta.layerCounts.set(link.targetLayer, (targetMeta.layerCounts.get(link.targetLayer) ?? 0) + 1);
            }
        });

        const layerIndexByName = this.buildLayerOrder(extracted.layerSequence);
        const nodes: SankeyNodeDatum[] = Array.from(nodeMetaById.entries()).map(([id, meta]) => {
            const layer = this.pickDominantLayer(meta.layerCounts, layerIndexByName);
            return {
                id,
                name: id,
                color: settings.useSingleNodeColor ? settings.singleNodeColor : this.host.colorPalette.getColor(id).value,
                order: meta.order,
                layer,
                layerIndex: layer ? layerIndexByName.get(layer) : undefined
            };
        });

        const layout = sankey<SankeyNodeDatum, SankeyLinkDatum>()
            .nodeId((node) => node.id)
            .nodeAlign(this.getAlignment(settings.nodeAlignment))
            .nodeWidth(settings.nodeWidth)
            .nodePadding(settings.nodeSpacing)
            .iterations(48)
            .extent([[bounds.x0, bounds.y0], [bounds.x1, bounds.y1]]);

        const graph = layout({
            nodes: nodes.map((node) => ({ ...node })),
            links: extracted.links.map((link) => ({ ...link }))
        });

        this.applyNodeAdjustments(graph, layout, bounds, settings);
        return graph;
    }

    private renderLinks(graph: SankeyGraph<SankeyNodeDatum, SankeyLinkDatum>, settings: SankeyChartSettings): void {
        const sortedLinks = [...graph.links].sort(
            (first, second) => this.getLinkRenderWidth(second, settings) - this.getLinkRenderWidth(first, settings)
        );

        this.linkGroup
            .selectAll<SVGPathElement, SankeyLink<SankeyNodeDatum, SankeyLinkDatum>>("path.sankey-link")
            .data(sortedLinks, (link) => link.key)
            .join("path")
            .attr("class", "sankey-link")
            .attr("d", (link) => (settings.useBezier
                ? this.getBezierRibbonPath(link, settings)
                : this.getLinearRibbonPath(link, settings)))
            .attr("fill", (link) => this.resolveLinkColor(link, settings))
            .attr("fill-opacity", settings.linkOpacity);
    }

    private renderNodes(graph: SankeyGraph<SankeyNodeDatum, SankeyLinkDatum>, settings: SankeyChartSettings): void {
        this.nodeGroup
            .selectAll<SVGRectElement, SankeyNode<SankeyNodeDatum, SankeyLinkDatum>>("rect.sankey-node")
            .data(graph.nodes, (node) => node.id)
            .join("rect")
            .attr("class", "sankey-node")
            .attr("x", (node) => node.x0 ?? 0)
            .attr("y", (node) => node.y0 ?? 0)
            .attr("width", (node) => Math.max(1, (node.x1 ?? 0) - (node.x0 ?? 0)))
            .attr("height", (node) => Math.max(1, (node.y1 ?? 0) - (node.y0 ?? 0)))
            .attr("rx", settings.nodeCornerRadius)
            .attr("ry", settings.nodeCornerRadius)
            .attr("fill", (node) => node.color)
            .attr("fill-opacity", settings.nodeOpacity)
            .attr("stroke", (node) => this.shade(node.color, -0.16))
            .attr("stroke-width", settings.nodeBorderWidth)
            .attr("stroke-opacity", settings.nodeBorderWidth > 0 ? settings.nodeBorderOpacity : 0);
    }

    private renderLabels(graph: SankeyGraph<SankeyNodeDatum, SankeyLinkDatum>, settings: SankeyChartSettings): void {
        if (!settings.showNodeLabels) {
            this.labelGroup.selectAll("*").remove();
            return;
        }

        const maxDepth = graph.nodes.reduce((depth, node) => Math.max(depth, node.depth ?? 0), 0);
        const labels = this.labelGroup
            .selectAll<SVGGElement, SankeyNode<SankeyNodeDatum, SankeyLinkDatum>>("g.sankey-label")
            .data(graph.nodes, (node) => node.id)
            .join((enter) => {
                const group = enter.append("g").attr("class", "sankey-label");
                group.append("rect").attr("class", "sankey-label-bg");
                const text = group.append("text").attr("class", "sankey-label-text");
                text.append("tspan").attr("class", "sankey-label-name");
                text.append("tspan").attr("class", "sankey-label-value").attr("x", 0).attr("dy", "1.2em");
                return group;
            });

        labels.each((node, index, groups) => {
            const labelGroup = select(groups[index]);
            const text = labelGroup.select<SVGTextElement>("text.sankey-label-text");
            const nameLine = text.select<SVGTSpanElement>("tspan.sankey-label-name");
            const valueLine = text.select<SVGTSpanElement>("tspan.sankey-label-value");

            const hasIncoming = (node.targetLinks?.length ?? 0) > 0;
            const hasOutgoing = (node.sourceLinks?.length ?? 0) > 0;
            const centerX = ((node.x0 ?? 0) + (node.x1 ?? 0)) / 2;
            const centerY = ((node.y0 ?? 0) + (node.y1 ?? 0)) / 2;

            let textAnchor: "start" | "middle" | "end" = "middle";
            let labelX = centerX;

            if (settings.labelPosition === "outside") {
                if (!hasIncoming) {
                    textAnchor = "end";
                    labelX = (node.x0 ?? 0) - settings.labelOffset;
                } else if (!hasOutgoing || (node.depth ?? 0) < (maxDepth / 2)) {
                    textAnchor = "start";
                    labelX = (node.x1 ?? 0) + settings.labelOffset;
                } else {
                    textAnchor = "end";
                    labelX = (node.x0 ?? 0) - settings.labelOffset;
                }
            }

            labelGroup.attr("transform", `translate(${labelX},${centerY})`);

            text
                .attr("text-anchor", textAnchor)
                .style("font-family", settings.labelFontFamily)
                .style("font-size", `${settings.labelFontSize}px`)
                .style("fill", settings.labelTextColor);

            const maxTextWidth = Math.max(42, settings.maxLabelWidth - (settings.labelPaddingX * 2));
            nameLine.text(this.truncateText(node.name, maxTextWidth, settings.labelFontSize));
            valueLine.text(this.formatValue(node.value ?? 0, settings)).attr("x", 0);

            const textBounds = (text.node() as SVGTextElement).getBBox();
            const bg = labelGroup.select<SVGRectElement>("rect.sankey-label-bg");
            if (settings.showLabelBackground) {
                bg.style("display", null)
                    .attr("x", textBounds.x - settings.labelPaddingX)
                    .attr("y", textBounds.y - settings.labelPaddingY)
                    .attr("width", textBounds.width + (settings.labelPaddingX * 2))
                    .attr("height", textBounds.height + (settings.labelPaddingY * 2))
                    .attr("rx", settings.labelCornerRadius)
                    .attr("ry", settings.labelCornerRadius)
                    .attr("fill", this.tint(node.color, 0.84))
                    .attr("fill-opacity", settings.labelBackgroundOpacity)
                    .attr("stroke", this.tint(node.color, 0.58));
            } else {
                bg.style("display", "none");
            }
        });
    }

    private getBezierRibbonPath(link: SankeyLink<SankeyNodeDatum, SankeyLinkDatum>, settings: SankeyChartSettings): string {
        const sourceNode = link.source as SankeyNode<SankeyNodeDatum, SankeyLinkDatum>;
        const targetNode = link.target as SankeyNode<SankeyNodeDatum, SankeyLinkDatum>;
        const sourceX = sourceNode.x1 ?? 0;
        const targetX = targetNode.x0 ?? 0;
        const sourceY = link.y0 ?? 0;
        const targetY = link.y1 ?? 0;
        const width = this.getLinkRenderWidth(link, settings);
        const curve = this.clamp(settings.linkCurvature, 0, 0.9);
        const dx = Math.max(0, targetX - sourceX);
        const c1x = sourceX + (dx * curve);
        const c2x = targetX - (dx * curve);
        const topS = sourceY - (width / 2);
        const botS = sourceY + (width / 2);
        const topT = targetY - (width / 2);
        const botT = targetY + (width / 2);
        return `M${sourceX},${topS}C${c1x},${topS} ${c2x},${topT} ${targetX},${topT}L${targetX},${botT}C${c2x},${botT} ${c1x},${botS} ${sourceX},${botS}Z`;
    }

    private getLinearRibbonPath(link: SankeyLink<SankeyNodeDatum, SankeyLinkDatum>, settings: SankeyChartSettings): string {
        const sourceNode = link.source as SankeyNode<SankeyNodeDatum, SankeyLinkDatum>;
        const targetNode = link.target as SankeyNode<SankeyNodeDatum, SankeyLinkDatum>;
        const sourceX = sourceNode.x1 ?? 0;
        const targetX = targetNode.x0 ?? 0;
        const sourceY = link.y0 ?? 0;
        const targetY = link.y1 ?? 0;
        const width = this.getLinkRenderWidth(link, settings);
        const topS = sourceY - (width / 2);
        const botS = sourceY + (width / 2);
        const topT = targetY - (width / 2);
        const botT = targetY + (width / 2);
        return `M${sourceX},${topS}L${targetX},${topT}L${targetX},${botT}L${sourceX},${botS}Z`;
    }

    private resolveLinkColor(link: SankeyLink<SankeyNodeDatum, SankeyLinkDatum>, settings: SankeyChartSettings): string {
        if (settings.useSingleLinkColor) {
            return settings.singleLinkColor;
        }
        const sourceNode = link.source as SankeyNode<SankeyNodeDatum, SankeyLinkDatum>;
        const targetNode = link.target as SankeyNode<SankeyNodeDatum, SankeyLinkDatum>;
        return settings.colorByTarget ? targetNode.color : sourceNode.color;
    }

    private getLinkRenderWidth(link: SankeyLink<SankeyNodeDatum, SankeyLinkDatum>, settings: SankeyChartSettings): number {
        const base = Math.max(0.5, link.width ?? 1);
        const scaled = base * settings.ribbonScale;
        return Math.max(settings.minRibbonHeight, scaled);
    }

    private applyNodeAdjustments(
        graph: SankeyGraph<SankeyNodeDatum, SankeyLinkDatum>,
        layout: SankeyLayout<SankeyGraph<SankeyNodeDatum, SankeyLinkDatum>, SankeyNodeDatum, SankeyLinkDatum>,
        bounds: ChartBounds,
        settings: SankeyChartSettings
    ): void {
        const nodesByColumn = new Map<number, Array<SankeyNode<SankeyNodeDatum, SankeyLinkDatum>>>();
        const rawColumns = new Set<number>();

        for (const node of graph.nodes) {
            const depth = node.depth ?? 0;
            rawColumns.add(settings.enableLayering && node.layerIndex !== undefined ? node.layerIndex : depth);
        }

        const normalizedColumns = Array.from(rawColumns.values()).sort((a, b) => a - b);
        const remap = new Map<number, number>();
        normalizedColumns.forEach((column, index) => remap.set(column, index));

        for (const node of graph.nodes) {
            const depth = node.depth ?? 0;
            const raw = settings.enableLayering && node.layerIndex !== undefined ? node.layerIndex : depth;
            const column = remap.get(raw) ?? 0;
            const list = nodesByColumn.get(column) ?? [];
            list.push(node);
            nodesByColumn.set(column, list);
        }

        this.positionColumns(nodesByColumn, bounds, settings);
        this.packColumnsVertically(nodesByColumn, bounds, settings);
        layout.update(graph);
    }

    private positionColumns(
        nodesByColumn: Map<number, Array<SankeyNode<SankeyNodeDatum, SankeyLinkDatum>>>,
        bounds: ChartBounds,
        settings: SankeyChartSettings
    ): void {
        const columns = Array.from(nodesByColumn.keys()).sort((a, b) => a - b);
        if (columns.length === 0) {
            return;
        }

        const availableWidth = Math.max(1, bounds.x1 - bounds.x0);
        if (columns.length === 1) {
            const x = bounds.x0 + ((availableWidth - settings.nodeWidth) / 2);
            nodesByColumn.get(columns[0])?.forEach((node) => {
                node.x0 = x;
                node.x1 = x + settings.nodeWidth;
            });
            return;
        }

        const maxGap = Math.max(1, (availableWidth - settings.nodeWidth) / (columns.length - 1));
        const gap = this.clamp(settings.columnSpacing, 1, maxGap);
        const usedWidth = settings.nodeWidth + (gap * (columns.length - 1));
        const startX = bounds.x0 + ((availableWidth - usedWidth) / 2);

        columns.forEach((column, orderIndex) => {
            const x = startX + (orderIndex * gap);
            nodesByColumn.get(column)?.forEach((node) => {
                node.x0 = x;
                node.x1 = x + settings.nodeWidth;
            });
        });
    }

    private packColumnsVertically(
        nodesByColumn: Map<number, Array<SankeyNode<SankeyNodeDatum, SankeyLinkDatum>>>,
        bounds: ChartBounds,
        settings: SankeyChartSettings
    ): void {
        const availableHeight = Math.max(1, bounds.y1 - bounds.y0);
        nodesByColumn.forEach((nodes) => {
            nodes.sort((first, second) => ((first.y0 ?? 0) - (second.y0 ?? 0)) || (first.order - second.order));
            if (nodes.length === 0) {
                return;
            }

            const baseHeights = nodes.map((node) => Math.max(1, (node.y1 ?? 0) - (node.y0 ?? 0)));
            const desiredHeights = baseHeights.map((height) => Math.max(height, settings.minNodeHeight));
            const extras = desiredHeights.map((height, index) => Math.max(0, height - baseHeights[index]));
            const extraTotal = extras.reduce((sum, value) => sum + value, 0);
            const desiredSpacing = nodes.length > 1 ? settings.nodeSpacing : 0;

            let heights = [...desiredHeights];
            let spacing = desiredSpacing;
            const desiredUsed = heights.reduce((sum, value) => sum + value, 0) + (spacing * Math.max(0, nodes.length - 1));

            if (desiredUsed > availableHeight && extraTotal > 0) {
                const overflow = desiredUsed - availableHeight;
                const keepRatio = this.clamp(1 - (overflow / extraTotal), 0, 1);
                heights = baseHeights.map((base, index) => base + (extras[index] * keepRatio));
            }

            const heightSum = heights.reduce((sum, value) => sum + value, 0);
            const maxSpacing = nodes.length > 1 ? ((availableHeight - heightSum) / (nodes.length - 1)) : 0;
            spacing = Math.max(0, Math.min(desiredSpacing, maxSpacing));

            let used = heightSum + (spacing * Math.max(0, nodes.length - 1));
            if (used > availableHeight) {
                const scale = availableHeight / Math.max(1, heightSum);
                heights = heights.map((height) => Math.max(1, height * scale));
                spacing = 0;
                used = heights.reduce((sum, value) => sum + value, 0);
            }

            let y = bounds.y0 + Math.max(0, ((availableHeight - used) / 2));
            nodes.forEach((node, index) => {
                const nodeHeight = heights[index];
                node.y0 = y;
                node.y1 = y + nodeHeight;
                y += nodeHeight + spacing;
            });
        });
    }

    private buildLayerOrder(layerSequence: string[]): Map<string, number> {
        const map = new Map<string, number>();
        const unique = Array.from(new Set(layerSequence.filter((layer) => Boolean(layer))));
        if (unique.length === 0) {
            return map;
        }

        const numeric = unique.every((layer) => Number.isFinite(Number(layer)));
        const ordered = numeric ? [...unique].sort((first, second) => Number(first) - Number(second)) : unique;
        ordered.forEach((layer, index) => map.set(layer, index));
        return map;
    }

    private pickDominantLayer(layerCounts: Map<string, number>, layerOrder: Map<string, number>): string | undefined {
        let selected: string | undefined;
        let bestCount = -1;
        let bestOrder = Number.MAX_SAFE_INTEGER;

        layerCounts.forEach((count, layer) => {
            const order = layerOrder.get(layer) ?? Number.MAX_SAFE_INTEGER;
            if (count > bestCount || (count === bestCount && order < bestOrder)) {
                selected = layer;
                bestCount = count;
                bestOrder = order;
            }
        });

        return selected;
    }

    private getCategoryByRole(categories: DataViewCategoryColumn[] | undefined, role: string): DataViewCategoryColumn | undefined {
        if (!categories) {
            return undefined;
        }
        return categories.find((column) => Boolean(column.source.roles?.[role]));
    }

    private toRequiredText(value: powerbi.PrimitiveValue): string {
        if (value === null || value === undefined) {
            return "";
        }
        return String(value).trim();
    }

    private toOptionalText(value: powerbi.PrimitiveValue | undefined): string | undefined {
        if (value === null || value === undefined) {
            return undefined;
        }
        const text = String(value).trim();
        return text.length > 0 ? text : undefined;
    }

    private getAlignment(mode: NodeAlignmentMode): (node: SankeyNode<SankeyNodeDatum, SankeyLinkDatum>, depth: number) => number {
        if (mode === "left") {
            return sankeyLeft;
        }
        if (mode === "right") {
            return sankeyRight;
        }
        if (mode === "justify") {
            return sankeyJustify;
        }
        return sankeyCenter;
    }

    private getChartBounds(width: number, height: number, settings: SankeyChartSettings): ChartBounds | null {
        const reserve = settings.showNodeLabels && settings.labelPosition === "outside" ? settings.labelColumnReserve : 0;
        const x0 = settings.canvasInset + settings.marginLeft + reserve;
        const x1 = width - settings.canvasInset - settings.marginRight - reserve;
        const y0 = settings.canvasInset + settings.marginTop;
        const y1 = height - settings.canvasInset - settings.marginBottom;

        if ((x1 - x0) < (settings.nodeWidth + 24) || (y1 - y0) < 32) {
            return null;
        }
        return { x0, x1, y0, y1 };
    }

    private getChartSettings(): SankeyChartSettings {
        const layout = this.formattingSettings.layoutCard;
        const nodes = this.formattingSettings.nodesCard;
        const links = this.formattingSettings.linksCard;
        const labels = this.formattingSettings.labelsCard;
        const colors = this.formattingSettings.colorsCard;
        const advanced = this.formattingSettings.advancedCard;

        const readColor = (value: powerbi.ThemeColorData | undefined, fallback: string): string => value?.value || fallback;

        return {
            nodeWidth: this.clamp(layout.nodeWidth.value, 6, 64),
            nodeSpacing: this.clamp(layout.nodeSpacing.value, 0, 120),
            columnSpacing: this.clamp(layout.columnSpacing.value, 1, 500),
            canvasInset: this.clamp(layout.canvasInset.value, 0, 400),
            marginTop: this.clamp(layout.marginTop.value, 0, 300),
            marginRight: this.clamp(layout.marginRight.value, 0, 300),
            marginBottom: this.clamp(layout.marginBottom.value, 0, 300),
            marginLeft: this.clamp(layout.marginLeft.value, 0, 300),
            nodeAlignment: this.toAlignmentMode(this.readEnumValue(layout.nodeAlignment.value, "center")),
            enableLayering: layout.enableLayering.value,
            minNodeHeight: this.clamp(nodes.minNodeHeight.value, 1, 240),
            nodeCornerRadius: this.clamp(nodes.nodeCornerRadius.value, 0, 20),
            nodeOpacity: this.clamp(nodes.nodeOpacity.value, 0.05, 1),
            nodeBorderWidth: this.clamp(nodes.nodeBorderWidth.value, 0, 8),
            nodeBorderOpacity: this.clamp(nodes.nodeBorderOpacity.value, 0, 1),
            useSingleNodeColor: nodes.useSingleNodeColor.value,
            singleNodeColor: readColor(nodes.singleNodeColor.value, "#258a86"),
            linkOpacity: this.clamp(links.linkOpacity.value, 0.05, 1),
            useBezier: links.useBezier.value,
            linkCurvature: this.clamp(links.linkCurvature.value, 0, 0.9),
            ribbonScale: this.clamp(links.ribbonScale.value, 0.2, 4),
            minRibbonHeight: this.clamp(links.minRibbonHeight.value, 0.2, 40),
            useSingleLinkColor: links.useSingleLinkColor.value,
            singleLinkColor: readColor(links.singleLinkColor.value, "#7b8fb2"),
            colorByTarget: links.colorByTarget.value,
            showNodeLabels: labels.showNodeLabels.value,
            labelFontFamily: labels.labelFontFamily.value || "Segoe UI",
            labelFontSize: this.clamp(labels.labelFontSize.value, 8, 36),
            labelPosition: this.toLabelPositionMode(this.readEnumValue(labels.labelPosition.value, "outside")),
            decimalPlaces: this.clamp(labels.decimalPlaces.value, 0, 8),
            valuePrefix: labels.valuePrefix.value ?? "",
            valueSuffix: labels.valueSuffix.value ?? "",
            labelOffset: this.clamp(labels.labelOffset.value, 0, 100),
            labelCornerRadius: this.clamp(labels.labelCornerRadius.value, 0, 28),
            labelPaddingX: this.clamp(labels.labelPaddingX.value, 0, 40),
            labelPaddingY: this.clamp(labels.labelPaddingY.value, 0, 40),
            showLabelBackground: labels.showLabelBackground.value,
            labelBackgroundOpacity: this.clamp(labels.labelBackgroundOpacity.value, 0, 1),
            labelTextColor: readColor(labels.labelTextColor.value, "#112332"),
            backgroundColor: readColor(colors.backgroundColor.value, "#eef1f3"),
            maxLabelWidth: this.clamp(advanced.maxLabelWidth.value, 40, 640),
            labelColumnReserve: this.clamp(advanced.labelColumnReserve.value, 0, 360)
        };
    }

    private toAlignmentMode(value: string): NodeAlignmentMode {
        const text = String(value || "center");
        if (text === "left" || text === "right" || text === "justify" || text === "center") {
            return text;
        }
        return "center";
    }

    private toLabelPositionMode(value: string): LabelPositionMode {
        return String(value || "outside") === "inside" ? "inside" : "outside";
    }

    private readEnumValue(value: unknown, fallback: string): string {
        if (typeof value === "string") {
            return value;
        }
        if (value && typeof value === "object" && "value" in value) {
            return String((value as { value: unknown }).value ?? fallback);
        }
        return fallback;
    }

    private truncateText(value: string, maxWidth: number, fontSize: number): string {
        if (!value) {
            return "";
        }
        const approxCharWidth = Math.max(4, fontSize * 0.58);
        const maxChars = Math.max(1, Math.floor(maxWidth / approxCharWidth));
        if (value.length <= maxChars) {
            return value;
        }
        if (maxChars <= 3) {
            return value.slice(0, maxChars);
        }
        return `${value.slice(0, maxChars - 3)}...`;
    }

    private formatValue(value: number, settings: SankeyChartSettings): string {
        const formatter = new Intl.NumberFormat("en-US", {
            minimumFractionDigits: settings.decimalPlaces,
            maximumFractionDigits: settings.decimalPlaces
        });
        return `${settings.valuePrefix}${formatter.format(value)}${settings.valueSuffix}`;
    }

    private clamp(value: number, min: number, max: number): number {
        return Math.max(min, Math.min(max, value));
    }

    private tint(colorValue: string, whiteRatio: number): string {
        const parsed = d3Color(colorValue);
        if (!parsed) {
            return colorValue;
        }
        const rgb = parsed.rgb();
        const mix = this.clamp(whiteRatio, 0, 1);
        const red = Math.round(rgb.r + ((255 - rgb.r) * mix));
        const green = Math.round(rgb.g + ((255 - rgb.g) * mix));
        const blue = Math.round(rgb.b + ((255 - rgb.b) * mix));
        return `rgb(${red}, ${green}, ${blue})`;
    }

    private shade(colorValue: string, amount: number): string {
        const parsed = d3Color(colorValue);
        if (!parsed) {
            return colorValue;
        }
        const rgb = parsed.rgb();
        const ratio = this.clamp(amount, -1, 1);
        const shadeChannel = (channel: number): number => {
            if (ratio >= 0) {
                return Math.round(channel + ((255 - channel) * ratio));
            }
            return Math.round(channel * (1 + ratio));
        };
        return `rgb(${shadeChannel(rgb.r)}, ${shadeChannel(rgb.g)}, ${shadeChannel(rgb.b)})`;
    }
}
