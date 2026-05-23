import './style.css';
import Papa from 'papaparse';
import Chart from 'chart.js/auto';

interface EmissionData {
  country: string;
  code: string;
  year: number;
  value: number;
}
let allData: EmissionData[] = [];
let chart: any;
let selectedIndex: number | null = null;

async function loadData() {

  // Load metadata
  const metaRes = await fetch("/data/metadata.json");
  const metadata = await metaRes.json();

  document.getElementById("title")!.textContent = metadata.chart.title;

  // Load CSV
  Papa.parse("/data/emissions.csv", {
    download: true,
    header: false,

    complete: function (results: any) {

      allData = results.data.map((row: any[]): EmissionData => ({
        country: row[0],
        code: row[1],
        year: Number(row[2]),
        value: Number(row[3])
      }));

      populateCountries();
      createChart("World");
    }
  });
}

loadData();

function populateCountries(): void {

  const select = document.getElementById("countrySelect") as HTMLSelectElement;;

  const countries = [...new Set(
    allData.map(d => d.country)
  )].sort();

  countries.forEach(country => {

    const option = document.createElement("option");

    option.value = country;
    option.textContent = country;

    select.appendChild(option);
  });

  select.addEventListener("change", (e) => {

    const chartTypeSelect = document.getElementById("chartType") as HTMLSelectElement;
    const chartType = chartTypeSelect.value;
    const target = e.target as HTMLSelectElement;

    createChart(target.value, chartType);
  });

  const chartTypeSelect = document.getElementById("chartType");

  chartTypeSelect!.addEventListener("change", (e) => {

    const countrySelect = document.getElementById("countrySelect") as HTMLSelectElement;
    const target = e.target as HTMLSelectElement;
    const selectedCountry = countrySelect.value;

    createChart(selectedCountry, target.value);
  });
}

function createChart(country: any, chartType = "bar"): void {

  const filtered: EmissionData[] = allData.filter(
    (d: EmissionData) => d.country === country
  );

  const labels: number[] = filtered.map(d => d.year);
  const values: number[] = filtered.map(d => d.value);

  const ctx = document.getElementById("myChart") as HTMLCanvasElement;

  const total: number = filtered.reduce((acc: number, row: EmissionData) => {
    return acc + row.value;
  }, 0);
  document.getElementById("stats")!.textContent = `Total cumulative emissions: ${total.toFixed(2)}`;

  // Destroy old chart before making new one
  if (chart) {
    chart.destroy();
  }

  chart = new Chart(ctx, {

    type: chartType as any,

    data: {
      labels: labels,

      datasets: [{
        label: `${country} CO₂ emissions`,
        data: values,
        borderWidth: 2,

        backgroundColor: values.map((_, index) =>
          index === selectedIndex
            ? "rgba(255, 99, 132, 0.8)"
            : "rgba(54, 162, 235, 0.5)"
        ),

        borderColor: values.map((_, index) =>
          index === selectedIndex
            ? "rgba(255, 99, 132, 1)"
            : "rgba(54, 162, 235, 1)"
        ),
      }]
    },

    options: {
      responsive: true,
      onClick: (event: any, elements: any) => {

        if (elements.length > 0) {

          const index = elements[0].index;

          selectedIndex = index;

          const year = labels[index];
          const value = values[index];

          document.getElementById("infoBox")!
            .textContent =
            `Year: ${year} | CO₂: ${value}`;

          createChart(country, chartType);
        }
      },
      onHover: function (event: any, chartElement: any) {

        event.native.target.style.cursor =
          chartElement.length
            ? 'pointer'
            : 'default';
      },
      scales: {
        y: {
          title: {
            display: true,
            text: "Tonnes per person"
          }
        },

        x: {
          title: {
            display: true,
            text: "Year"
          }
        }
      }
    }
  });
}