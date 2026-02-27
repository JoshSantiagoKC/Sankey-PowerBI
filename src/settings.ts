/*
 *  Power BI Visualizations
 *
 *  Copyright (c) Microsoft Corporation
 *  All rights reserved.
 *  MIT License
 *
 *  Permission is hereby granted, free of charge, to any person obtaining a copy
 *  of this software and associated documentation files (the ""Software""), to deal
 *  in the Software without restriction, including without limitation the rights
 *  to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 *  copies of the Software, and to permit persons to whom the Software is
 *  furnished to do so, subject to the following conditions:
 *
 *  The above copyright notice and this permission notice shall be included in
 *  all copies or substantial portions of the Software.
 *
 *  THE SOFTWARE IS PROVIDED *AS IS*, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 *  IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 *  FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 *  AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 *  LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 *  OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 *  THE SOFTWARE.
 */

"use strict";

import powerbi from "powerbi-visuals-api";
import { formattingSettings } from "powerbi-visuals-utils-formattingmodel";

import data = powerbi.data;
import FormattingSettingsCard = formattingSettings.SimpleCard;
import FormattingSettingsSlice = formattingSettings.Slice;
import FormattingSettingsModel = formattingSettings.Model;

export interface DynamicColorEntry {
    key: string;
    displayName: string;
    defaultColor: string;
    hasOverride: boolean;
    selector: data.Selector;
}

class KeyedColorPicker extends formattingSettings.ColorPicker {
    public readonly key: string;
    public readonly hasOverride: boolean;
    public readonly baseColor: string;

    constructor(entry: DynamicColorEntry) {
        super({
            name: "fill",
            displayName: entry.displayName,
            value: { value: entry.defaultColor },
            selector: entry.selector
        });

        this.key = entry.key;
        this.hasOverride = entry.hasOverride;
        this.baseColor = entry.defaultColor;
    }
}

class LayoutCardSettings extends FormattingSettingsCard {
    nodeWidth = new formattingSettings.Slider({
        name: "nodeWidth",
        displayName: "Node width",
        value: 20
    });

    nodeSpacing = new formattingSettings.Slider({
        name: "nodeSpacing",
        displayName: "Node spacing",
        value: 120
    });

    columnSpacing = new formattingSettings.Slider({
        name: "columnSpacing",
        displayName: "Row spacing",
        value: 18
    });

    canvasInset = new formattingSettings.Slider({
        name: "canvasInset",
        displayName: "Canvas inset",
        value: 8
    });

    marginTop = new formattingSettings.NumUpDown({
        name: "marginTop",
        displayName: "Margin top",
        value: 0
    });

    marginRight = new formattingSettings.NumUpDown({
        name: "marginRight",
        displayName: "Margin right",
        value: 0
    });

    marginBottom = new formattingSettings.NumUpDown({
        name: "marginBottom",
        displayName: "Margin bottom",
        value: 0
    });

    marginLeft = new formattingSettings.NumUpDown({
        name: "marginLeft",
        displayName: "Margin left",
        value: 0
    });

    nodeAlignment = new formattingSettings.ItemDropdown({
        name: "nodeAlignment",
        displayName: "Node alignment",
        value: { value: "justify", displayName: "Justify" },
        items: [
            { value: "left", displayName: "Left" },
            { value: "center", displayName: "Center" },
            { value: "right", displayName: "Right" },
            { value: "justify", displayName: "Justify" }
        ] as powerbi.IEnumMember[]
    });

    enableLayering = new formattingSettings.ToggleSwitch({
        name: "enableLayering",
        displayName: "Enable node layering",
        value: false
    });

    name: string = "layout";
    displayName: string = "Layout";
    slices: Array<FormattingSettingsSlice> = [
        this.nodeWidth,
        this.nodeSpacing,
        this.columnSpacing,
        this.canvasInset,
        this.marginTop,
        this.marginRight,
        this.marginBottom,
        this.marginLeft,
        this.nodeAlignment,
        this.enableLayering
    ];
}

class NodesCardSettings extends FormattingSettingsCard {
    minNodeHeight = new formattingSettings.Slider({
        name: "minNodeHeight",
        displayName: "Min node height",
        value: 16
    });

    nodeCornerRadius = new formattingSettings.Slider({
        name: "nodeCornerRadius",
        displayName: "Node corner radius",
        value: 2
    });

    nodeOpacity = new formattingSettings.Slider({
        name: "nodeOpacity",
        displayName: "Node opacity",
        value: 1
    });

    nodeBorderWidth = new formattingSettings.Slider({
        name: "nodeBorderWidth",
        displayName: "Node border width",
        value: 0
    });

    nodeBorderOpacity = new formattingSettings.Slider({
        name: "nodeBorderOpacity",
        displayName: "Node border opacity",
        value: 0.55
    });

    useSingleNodeColor = new formattingSettings.ToggleSwitch({
        name: "useSingleNodeColor",
        displayName: "Single node color",
        value: false
    });

    singleNodeColor = new formattingSettings.ColorPicker({
        name: "singleNodeColor",
        displayName: "Node color",
        value: { value: "#258a86" }
    });

    name: string = "nodes";
    displayName: string = "Nodes";
    slices: Array<FormattingSettingsSlice> = [
        this.minNodeHeight,
        this.nodeCornerRadius,
        this.nodeOpacity,
        this.nodeBorderWidth,
        this.nodeBorderOpacity,
        this.useSingleNodeColor,
        this.singleNodeColor
    ];

    onPreProcess(): void {
        this.singleNodeColor.visible = true;
    }
}

class LinksCardSettings extends FormattingSettingsCard {
    linkOpacity = new formattingSettings.Slider({
        name: "linkOpacity",
        displayName: "Link opacity",
        value: 0.46
    });

    useBezier = new formattingSettings.ToggleSwitch({
        name: "useBezier",
        displayName: "Bezier links",
        value: true
    });

    linkCurvature = new formattingSettings.Slider({
        name: "linkCurvature",
        displayName: "Link curvature",
        value: 0.42
    });

    ribbonScale = new formattingSettings.Slider({
        name: "ribbonScale",
        displayName: "Ribbon thickness",
        value: 1
    });

    minRibbonHeight = new formattingSettings.Slider({
        name: "minRibbonHeight",
        displayName: "Min ribbon height",
        value: 1
    });

    useSingleLinkColor = new formattingSettings.ToggleSwitch({
        name: "useSingleLinkColor",
        displayName: "Single link color",
        value: false
    });

    singleLinkColor = new formattingSettings.ColorPicker({
        name: "singleLinkColor",
        displayName: "Link color",
        value: { value: "#7b8fb2" }
    });

    colorByTarget = new formattingSettings.ToggleSwitch({
        name: "colorByTarget",
        displayName: "Color by target node",
        value: true
    });

    name: string = "links";
    displayName: string = "Links";
    slices: Array<FormattingSettingsSlice> = [
        this.linkOpacity,
        this.useBezier,
        this.linkCurvature,
        this.ribbonScale,
        this.minRibbonHeight,
        this.useSingleLinkColor,
        this.singleLinkColor,
        this.colorByTarget
    ];

    onPreProcess(): void {
        this.linkCurvature.visible = this.useBezier.value;
        this.singleLinkColor.visible = true;
        this.colorByTarget.visible = !this.useSingleLinkColor.value;
    }
}

class LabelsCardSettings extends FormattingSettingsCard {
    showNodeLabels = new formattingSettings.ToggleSwitch({
        name: "showNodeLabels",
        displayName: "Show labels",
        value: true
    });

    labelFontFamily = new formattingSettings.FontPicker({
        name: "labelFontFamily",
        displayName: "Font",
        value: "Segoe UI"
    });

    labelFontSize = new formattingSettings.Slider({
        name: "labelFontSize",
        displayName: "Size",
        value: 14
    });

    labelPosition = new formattingSettings.ItemDropdown({
        name: "labelPosition",
        displayName: "Position",
        value: { value: "outside", displayName: "Outside" },
        items: [
            { value: "outside", displayName: "Outside" },
            { value: "inside", displayName: "Inside" }
        ] as powerbi.IEnumMember[]
    });

    decimalPlaces = new formattingSettings.NumUpDown({
        name: "decimalPlaces",
        displayName: "Decimal places",
        value: 0
    });

    valuePrefix = new formattingSettings.TextInput({
        name: "valuePrefix",
        displayName: "Prefix",
        value: "$",
        placeholder: "$"
    });

    valueSuffix = new formattingSettings.TextInput({
        name: "valueSuffix",
        displayName: "Suffix",
        value: "",
        placeholder: "e.g. M"
    });

    labelOffset = new formattingSettings.Slider({
        name: "labelOffset",
        displayName: "Outside offset",
        value: 16
    });

    labelCornerRadius = new formattingSettings.Slider({
        name: "labelCornerRadius",
        displayName: "Corner radius",
        value: 12
    });

    labelPaddingX = new formattingSettings.Slider({
        name: "labelPaddingX",
        displayName: "Padding X",
        value: 14
    });

    labelPaddingY = new formattingSettings.Slider({
        name: "labelPaddingY",
        displayName: "Padding Y",
        value: 9
    });

    showLabelBackground = new formattingSettings.ToggleSwitch({
        name: "showLabelBackground",
        displayName: "Label background",
        value: true
    });

    labelBackgroundOpacity = new formattingSettings.Slider({
        name: "labelBackgroundOpacity",
        displayName: "Background opacity",
        value: 0.92
    });

    labelTextColor = new formattingSettings.ColorPicker({
        name: "labelTextColor",
        displayName: "Text color",
        value: { value: "#112332" }
    });

    name: string = "labels";
    displayName: string = "Labels";
    slices: Array<FormattingSettingsSlice> = [
        this.showNodeLabels,
        this.labelFontFamily,
        this.labelFontSize,
        this.labelPosition,
        this.decimalPlaces,
        this.valuePrefix,
        this.valueSuffix,
        this.labelOffset,
        this.labelCornerRadius,
        this.labelPaddingX,
        this.labelPaddingY,
        this.showLabelBackground,
        this.labelBackgroundOpacity,
        this.labelTextColor
    ];

    onPreProcess(): void {
        const visible = this.showNodeLabels.value;
        this.labelFontFamily.visible = visible;
        this.labelFontSize.visible = visible;
        this.labelPosition.visible = visible;
        this.decimalPlaces.visible = visible;
        this.valuePrefix.visible = visible;
        this.valueSuffix.visible = visible;
        this.labelOffset.visible = visible && this.labelPosition.value?.value === "outside";
        this.labelCornerRadius.visible = visible;
        this.labelPaddingX.visible = visible;
        this.labelPaddingY.visible = visible;
        this.showLabelBackground.visible = visible;
        this.labelBackgroundOpacity.visible = visible && this.showLabelBackground.value;
        this.labelTextColor.visible = visible;
    }
}

class ColorsCardSettings extends FormattingSettingsCard {
    showBackground = new formattingSettings.ToggleSwitch({
        name: "showBackground",
        displayName: "Show background",
        value: false
    });

    backgroundColor = new formattingSettings.ColorPicker({
        name: "backgroundColor",
        displayName: "Background",
        value: { value: "#eef1f3" }
    });

    name: string = "colors";
    displayName: string = "Colors";
    slices: Array<FormattingSettingsSlice> = [this.showBackground, this.backgroundColor];

    onPreProcess(): void {
        this.backgroundColor.visible = this.showBackground.value;
    }
}

class NodeColorsCardSettings extends FormattingSettingsCard {
    private colorPickers: KeyedColorPicker[];

    constructor() {
        super();
        this.colorPickers = VisualFormattingSettingsModel.nodeColorEntries.map((entry) => new KeyedColorPicker(entry));
        this.slices = this.colorPickers;
        this.visible = this.colorPickers.length > 0;
    }

    name: string = "nodeColors";
    displayName: string = "Node colors";
    slices: Array<FormattingSettingsSlice> = [];

    getColorMap(): Map<string, string> {
        const colors = new Map<string, string>();
        this.colorPickers.forEach((picker) => {
            const currentColor = picker.value?.value;
            if (!currentColor) {
                return;
            }

            const changedFromBase = currentColor.toLowerCase() !== picker.baseColor.toLowerCase();
            if (picker.hasOverride || changedFromBase) {
                colors.set(picker.key, currentColor);
            }
        });
        return colors;
    }
}

class LinkColorsCardSettings extends FormattingSettingsCard {
    private colorPickers: KeyedColorPicker[];

    constructor() {
        super();
        this.colorPickers = VisualFormattingSettingsModel.linkColorEntries.map((entry) => new KeyedColorPicker(entry));
        this.slices = this.colorPickers;
        this.visible = this.colorPickers.length > 0;
    }

    name: string = "linkColors";
    displayName: string = "Link colors";
    slices: Array<FormattingSettingsSlice> = [];

    getColorMap(): Map<string, string> {
        const colors = new Map<string, string>();
        this.colorPickers.forEach((picker) => {
            const currentColor = picker.value?.value;
            if (!currentColor) {
                return;
            }

            const changedFromBase = currentColor.toLowerCase() !== picker.baseColor.toLowerCase();
            if (picker.hasOverride || changedFromBase) {
                colors.set(picker.key, currentColor);
            }
        });
        return colors;
    }
}

class AdvancedCardSettings extends FormattingSettingsCard {
    maxLabelWidth = new formattingSettings.Slider({
        name: "maxLabelWidth",
        displayName: "Max label width",
        value: 240
    });

    labelColumnReserve = new formattingSettings.Slider({
        name: "labelColumnReserve",
        displayName: "Label column reserve",
        value: 24
    });

    name: string = "advanced";
    displayName: string = "Advanced";
    slices: Array<FormattingSettingsSlice> = [this.maxLabelWidth, this.labelColumnReserve];
}

export class VisualFormattingSettingsModel extends FormattingSettingsModel {
    public static nodeColorEntries: DynamicColorEntry[] = [];
    public static linkColorEntries: DynamicColorEntry[] = [];

    public static setDynamicColorEntries(nodeEntries: DynamicColorEntry[], linkEntries: DynamicColorEntry[]): void {
        this.nodeColorEntries = nodeEntries;
        this.linkColorEntries = linkEntries;
    }

    layoutCard = new LayoutCardSettings();
    nodesCard = new NodesCardSettings();
    linksCard = new LinksCardSettings();
    labelsCard = new LabelsCardSettings();
    colorsCard = new ColorsCardSettings();
    nodeColorsCard = new NodeColorsCardSettings();
    linkColorsCard = new LinkColorsCardSettings();
    advancedCard = new AdvancedCardSettings();

    cards = [
        this.layoutCard,
        this.nodesCard,
        this.linksCard,
        this.labelsCard,
        this.colorsCard,
        this.nodeColorsCard,
        this.linkColorsCard,
        this.advancedCard
    ];
}
