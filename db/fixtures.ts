
import { meals } from './schema';

export const mealFixtures = [
  {
    name: "Breakfast Bowl",
    mealType: "breakfast",
    date: new Date("2024-02-01"),
    type: "eaten",
    components: JSON.stringify([{
      name: "Oatmeal",
      description: "1 cup cooked",
      metrics: {
        calories: 150,
        fat_g: 3,
        protein_g: 5,
        carbs_g: 27
      }
    }])
  },
  {
    name: "Grilled Chicken Salad",
    mealType: "lunch",
    date: new Date("2024-02-01"),
    type: "eaten",
    components: JSON.stringify([{
      name: "Chicken Breast",
      description: "6 oz grilled",
      metrics: {
        calories: 185,
        fat_g: 4,
        protein_g: 35,
        carbs_g: 0
      }
    }])
  }
];
