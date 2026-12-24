/**
 * Small SVG charts with the component and prop names of Recharts, limited to what this site uses.
 *
 *   <ResponsiveContainer width="100%" height={250}>
 *     <LineChart data={rows} margin={{ top: 5, right: 0, left: 5, bottom: 0 }}>
 *       <XAxis dataKey="date" … />
 *       <YAxis … />
 *       <Tooltip content={<MyTooltip />} />
 *       <Line dataKey="value" stroke="var(--color-accent)" dot={false} />
 *     </LineChart>
 *   </ResponsiveContainer>
 *
 * From back to front, a chart draws its grid, areas, bars, lines and points. Parts of the same kind follow the order in
 * which they are written.
 */

export { AreaChart, BarChart, ComposedChart, LineChart, ScatterChart } from './Chart';
export {
  Area,
  Bar,
  CartesianGrid,
  Legend,
  Line,
  ReferenceArea,
  ReferenceLine,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from './components';
export { ResponsiveContainer } from './ResponsiveContainer';
