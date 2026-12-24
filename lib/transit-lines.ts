type LineColor = { background: string; text: string };

const line = (background: string, text: "#000" | "#fff"): LineColor => ({
  background,
  text,
});

/**
 * Official sign colours, keyed like `metro_lines` in the data.
 * Source: https://data.iledefrance-mobilites.fr/explore/dataset/referentiel-des-lignes/
 */
export const LINE_COLORS: Record<string, LineColor> = {
  "METRO 1": line("#ffbe00", "#000"),
  "METRO 2": line("#0055c8", "#fff"),
  "METRO 3": line("#6e6e00", "#fff"),
  "METRO 3bis": line("#82c8e6", "#000"),
  "METRO 4": line("#a0006e", "#fff"),
  "METRO 5": line("#ff5a00", "#000"),
  "METRO 6": line("#82dc73", "#000"),
  "METRO 7": line("#ff82b4", "#000"),
  "METRO 7bis": line("#82dc73", "#000"),
  "METRO 8": line("#d282be", "#000"),
  "METRO 9": line("#d2d200", "#000"),
  "METRO 10": line("#dc9600", "#000"),
  "METRO 11": line("#6e491e", "#fff"),
  "METRO 12": line("#00643c", "#fff"),
  "METRO 13": line("#82c8e6", "#000"),
  "METRO 14": line("#640082", "#fff"),
  "RER A": line("#ff1400", "#fff"),
  "RER B": line("#3c91dc", "#fff"),
  "RER C": line("#ffbe00", "#000"),
  "RER D": line("#00643c", "#fff"),
  "RER E": line("#a0006e", "#fff"),
};
