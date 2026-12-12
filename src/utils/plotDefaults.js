function getPlotlyDefault1(yaxisTitle, xaxisTitle, chartTitle) {
	return {
		title: {
			text: chartTitle,
		},
		margin: { t: 25, b: 25, l: 50, r: 50 },
		plot_bgcolor: "#1a1e24",
		paper_bgcolor: "#1a1e24",
		font: { 
			family: "Titillium Web, sans-serif",
			color: "#ffffff"
		},
		yaxis: {
			gridcolor: "#ffffff66",
			title: {
				text: yaxisTitle,
			},
		},
		xaxis: {
			gridcolor: "#ffffff66",
			title: {
				text: xaxisTitle,
			},
		},
		// a fixed uirevision keeps weapons hidden in the legend when the chart updates
		legend: { orientation: "h", uirevision: "keep" },
		// plotly 2 changed the default to "closest", which only shows a tooltip right next to a point
		hovermode: "x",
	};
}

const DEFAULT_PLOT_2 = {
	// hides the "Share chart..." button, which uploads to the Plotly cloud
	showSendToCloud: false,
	responsive: true,
	// shown by default before plotly 2
	modeBarButtonsToAdd: ["togglespikelines", "v1hovermode"],
};

function getPlotlyDefault2() {
	return DEFAULT_PLOT_2;
}

export { getPlotlyDefault1, getPlotlyDefault2 };
