import { describe, expect, it } from '@jest/globals';

import {
  findIngredientSection,
  isNumberHeavy,
  joinHyphenatedBreaks,
  MAX_INGREDIENT_LENGTH,
} from '@/scan/ingredientSection';

describe('findIngredientSection', () => {
  describe('strategy 1: "Ingredients:" label', () => {
    it('takes the text after the label up to a terminator line', () => {
      const text = [
        'CHOCO CRUNCH',
        'Ingredients: Sugar, wheat flour, cocoa butter,',
        'whole milk powder, emulsifier (soy lecithin).',
        'Contains milk, wheat and soy.',
        'Best before: see top',
      ].join('\n');

      expect(findIngredientSection(text)).toEqual({
        text: 'Sugar, wheat flour, cocoa butter, whole milk powder, emulsifier (soy lecithin).',
        strategy: 'labelWithColon',
      });
    });

    it('stops at an inline terminator followed by a colon', () => {
      const text = 'INGREDIENTS: oats, honey, salt. Allergens: may contain nuts';
      expect(findIngredientSection(text)?.text).toBe('oats, honey, salt.');
    });

    it.each([
      'May contain traces of nuts',
      'Nutrition information per 100g',
      'Storage: keep dry',
      'Use by 12/12',
      'Manufactured by ACME',
      'Directions: heat and serve',
      'Net Wt 200g',
      'Warning: choking hazard',
      'Made in Nepal',
      'Product of India',
    ])('stops at the terminator line "%s"', (terminator) => {
      const text = `Ingredients: rice, lentils, turmeric\n${terminator}\nmore text`;
      expect(findIngredientSection(text)?.text).toBe('rice, lentils, turmeric');
    });

    it('accepts the singular label and a full-width colon', () => {
      expect(findIngredientSection('Ingredient： water')?.text).toBe('water');
    });
  });

  describe('strategy 2: line starting with "Ingredients" without a colon', () => {
    it('joins following lines until a blank line', () => {
      const text = ['Ingredients', 'water, sugar, citric acid,', 'natural flavouring', '', 'Shake well'].join('\n');
      expect(findIngredientSection(text)).toEqual({
        text: 'water, sugar, citric acid, natural flavouring',
        strategy: 'labelLine',
      });
    });

    it('stops at a terminator line', () => {
      const text = ['INGREDIENTS', 'maize, sunflower oil, salt', 'Contains: none'].join('\n');
      expect(findIngredientSection(text)?.text).toBe('maize, sunflower oil, salt');
    });
  });

  describe('strategy 3: comma density', () => {
    it('finds an unlabeled comma-dense block', () => {
      const text = [
        'Tasty Biscuits',
        '',
        'wheat flour, sugar, palm oil, glucose syrup, salt, raising agents',
        '',
        'Keep in a cool dry place',
      ].join('\n');
      expect(findIngredientSection(text)).toEqual({
        text: 'wheat flour, sugar, palm oil, glucose syrup, salt, raising agents',
        strategy: 'commaDensity',
      });
    });

    it('ignores number-heavy nutrition lines', () => {
      const text = ['Energy 1520kJ, 360kcal, Fat 12g, Sugars 30g, Salt 0.5g, Fibre 2g'].join('\n');
      expect(findIngredientSection(text)).toBeNull();
    });

    it('rejects prose with too few commas per word', () => {
      const text =
        'This is a long sentence, with some commas, that goes on and on about the history of the company, ' +
        'its founders and many other things that are definitely not ingredients at all in any way, shape or form';
      expect(findIngredientSection(text)).toBeNull();
    });

    it('uses ML Kit blocks when provided and picks the densest', () => {
      const blocks = ['Best biscuits in town', 'a, b, c, d, e', 'flour, sugar, butter, eggs, milk, salt, vanilla'];
      expect(findIngredientSection(blocks.join('\n'), blocks)?.text).toBe(
        'flour, sugar, butter, eggs, milk, salt, vanilla'
      );
    });
  });

  describe('clean-up', () => {
    it('joins hyphenated line breaks and collapses whitespace', () => {
      const text = 'Ingredients: water,   glu-\ncose syrup,\n\tsalt';
      expect(findIngredientSection(text)?.text).toBe('water, glucose syrup, salt');
    });

    it('caps the length', () => {
      const text = `Ingredients: ${'sugar, '.repeat(2000)}`;
      expect(findIngredientSection(text)!.text.length).toBeLessThanOrEqual(MAX_INGREDIENT_LENGTH);
    });

    it('handles Windows line endings', () => {
      expect(findIngredientSection('Ingredients: a, b\r\nContains: c')?.text).toBe('a, b');
    });
  });

  it('returns null for empty or unrelated text', () => {
    expect(findIngredientSection('')).toBeNull();
    expect(findIngredientSection('   \n  ')).toBeNull();
    expect(findIngredientSection('Hello world\nThis is a label')).toBeNull();
  });

  it('returns null when the label has nothing after it', () => {
    expect(findIngredientSection('Ingredients:\nContains: milk')).toBeNull();
  });
});

describe('joinHyphenatedBreaks', () => {
  it('only joins letters split by a hyphen and newline', () => {
    expect(joinHyphenatedBreaks('glu-\ncose')).toBe('glucose');
    expect(joinHyphenatedBreaks('E-471')).toBe('E-471');
    expect(joinHyphenatedBreaks('10-\n20')).toBe('10-\n20');
  });
});

describe('isNumberHeavy', () => {
  it('flags nutrition table rows', () => {
    expect(isNumberHeavy('Energy 1520kJ 360kcal')).toBe(true);
    expect(isNumberHeavy('Protein 8.2 g  Carbohydrate 61 g')).toBe(true);
  });

  it('keeps ingredient lines', () => {
    expect(isNumberHeavy('sugar, wheat flour, salt, emulsifier E471')).toBe(false);
  });
});
