import { computeUiScale, scaleStyles } from '../scale';

describe('computeUiScale', () => {
  it('keeps phones at exactly 1', () => {
    expect(computeUiScale(375, 667)).toBe(1);
    expect(computeUiScale(440, 956)).toBe(1);
    expect(computeUiScale(412, 915)).toBe(1);
  });

  it('grows the interface on tablets, limited by the height', () => {
    expect(computeUiScale(744, 1133)).toBe(1.29); // iPad mini
    expect(computeUiScale(1032, 1376)).toBe(1.56); // iPad Pro 13"
    expect(computeUiScale(800, 1280)).toBe(1.45); // Android tablet
  });

  it('never goes above 1.8', () => {
    expect(computeUiScale(2000, 3000)).toBe(1.8);
  });
});

describe('scaleStyles', () => {
  it('scales lengths, fonts and shadow offsets but not colours, percentages, flex or borders', () => {
    const styles = scaleStyles(
      {
        box: {
          width: 10,
          height: '50%',
          padding: 4,
          borderWidth: 1,
          flex: 1,
          backgroundColor: '#fff',
          shadowOffset: { width: 0, height: 8 },
        },
        text: { fontSize: 16, fontWeight: '700' },
      },
      1.5,
    );
    expect(styles.box).toEqual({
      width: 15,
      height: '50%',
      padding: 6,
      borderWidth: 1,
      flex: 1,
      backgroundColor: '#fff',
      shadowOffset: { width: 0, height: 12 },
    });
    expect(styles.text).toEqual({ fontSize: 24, fontWeight: '700' });
  });

  it('returns the same styles when the scale is 1', () => {
    const styles = { a: { width: 3 } };
    expect(scaleStyles(styles, 1)).toBe(styles);
  });
});
