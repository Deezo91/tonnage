/* Built-in foods. Typical values for generic foods, rounded; brands and recipes differ.
   Name | serving | grams | calories | protein | carbs | fat | group                       */
'use strict';
const FOODS_SRC = `
Chicken breast, cooked|4 oz|113|187|35|0|4|Protein
Chicken thigh, cooked, no skin|4 oz|113|203|28|0|9.2|Protein
Chicken drumstick, cooked, with skin|1 drumstick|75|161|20|0|8.4|Protein
Chicken wings, cooked, with skin|4 wings|136|395|37|0|26.5|Protein
Rotisserie chicken|4 oz|113|215|28|0|11|Protein
Ground chicken, cooked|4 oz|113|214|26|0|12|Protein
Turkey breast, cooked|4 oz|113|166|34|0|2.4|Protein
Ground turkey 93% lean, cooked|4 oz|113|241|30.5|0|13|Protein
Deli turkey|2 oz|56|60|10|2|1|Protein
Deli ham|2 oz|56|65|10|2|2|Protein
Ground beef 80% lean, cooked|4 oz|113|307|29|0|20|Protein
Ground beef 90% lean, cooked|4 oz|113|246|30|0|13|Protein
Sirloin steak, cooked|4 oz|113|229|33|0|10|Protein
Ribeye steak, cooked|4 oz|113|309|28|0|21|Protein
Flank steak, cooked|4 oz|113|218|32|0|9.3|Protein
Beef brisket, cooked|4 oz|113|328|30|0|22|Protein
Beef jerky|1 oz|28|116|9.4|3.1|7.3|Protein
Pork chop, cooked|4 oz|113|236|30|0|12|Protein
Pork tenderloin, cooked|4 oz|113|162|29.6|0|4|Protein
Pulled pork, no sauce|4 oz|113|275|30|0|16.4|Protein
Bacon, cooked|2 slices|16|86|6|0.2|6.7|Protein
Pork sausage link, cooked|2 links|46|149|8.9|0.6|12.5|Protein
Pork ribs, cooked|4 oz|113|360|28|0|27|Protein
Lamb, cooked|4 oz|113|292|29|0|18.8|Protein
Salmon, cooked|4 oz|113|233|25|0|14|Protein
Tilapia, cooked|4 oz|113|145|29.6|0|3|Protein
Cod, cooked|4 oz|113|119|26|0|1|Protein
Tuna, canned in water|1 can|113|131|29|0|1|Protein
Tuna steak, cooked|4 oz|113|147|33|0|0.7|Protein
Shrimp, cooked|4 oz|113|112|27|0.2|0.3|Protein
Crab, cooked|4 oz|113|110|22|0|2|Protein
Sardines, canned in oil|1 can|92|191|22.6|0|10.5|Protein
Egg, whole|1 large|50|72|6.3|0.4|4.8|Protein
Egg white|1 large|33|17|3.6|0.2|0.1|Protein
Liquid egg whites|1/2 cup|122|63|13.3|0.9|0.2|Protein
Hard-boiled egg|1 large|50|78|6.3|0.6|5.3|Protein
Scrambled eggs with butter|2 eggs|122|182|12.2|2|13.4|Protein
Tofu, firm|4 oz|113|144|17|3|9|Protein
Tempeh|4 oz|113|217|23|8.6|12.2|Protein
Edamame, shelled|1 cup|155|188|18.5|13.8|8|Protein
Seitan|3 oz|85|105|21|4|0.5|Protein
Veggie burger patty|1 patty|70|124|11|10|4.4|Protein
Whey protein powder|1 scoop|31|120|24|3|1.5|Protein
Casein protein powder|1 scoop|33|120|24|4|1|Protein
Plant protein powder|1 scoop|35|130|22|5|2.5|Protein
Protein bar|1 bar|60|210|20|22|7.5|Protein
Protein shake, ready to drink|1 bottle|325|160|30|4|3|Protein
Greek yogurt, nonfat plain|3/4 cup|170|100|17.3|6.1|0.7|Dairy
Greek yogurt, 2% plain|3/4 cup|170|124|17|6.7|3.3|Dairy
Greek yogurt, flavored|1 cup container|150|140|12|20|1.5|Dairy
Yogurt, plain whole milk|1 cup|245|149|8.5|11.4|8|Dairy
Cottage cheese, low fat|1 cup|226|183|24|10.8|5.1|Dairy
Milk, whole|1 cup|244|149|7.7|11.7|7.9|Dairy
Milk, 2%|1 cup|244|122|8.1|11.7|4.8|Dairy
Milk, skim|1 cup|245|83|8.3|12.2|0.2|Dairy
Chocolate milk, low fat|1 cup|250|180|8|29|3.5|Dairy
Almond milk, unsweetened|1 cup|240|37|1.4|1.4|2.7|Dairy
Oat milk|1 cup|240|120|3|16|5|Dairy
Soy milk, unsweetened|1 cup|243|80|7|4.2|3.9|Dairy
Cheddar cheese|1 slice|28|113|6.4|0.9|9.3|Dairy
Mozzarella, part skim|1 oz|28|72|6.9|0.8|4.5|Dairy
String cheese|1 stick|28|80|7|1|5.5|Dairy
American cheese|1 slice|21|64|3.5|1.5|5|Dairy
Parmesan, grated|1 tbsp|5|21|1.4|0.7|1.4|Dairy
Feta cheese|1 oz|28|75|4|1.1|6|Dairy
Swiss cheese|1 slice|28|110|7.6|0.4|8.7|Dairy
Cream cheese|1 tbsp|15|51|0.9|0.8|5|Dairy
Sour cream|2 tbsp|24|47|0.6|1.1|4.6|Dairy
Half and half|2 tbsp|30|39|0.9|1.3|3.5|Dairy
Whipped cream|2 tbsp|6|15|0.2|0.8|1.3|Dairy
Ice cream, vanilla|2/3 cup|88|182|3.1|20.8|9.7|Sweets
White rice, cooked|1 cup|158|205|4.3|44.5|0.4|Carbs
Brown rice, cooked|1 cup|195|216|5|44.8|1.8|Carbs
Jasmine rice, cooked|1 cup|158|205|4.2|45|0.4|Carbs
Fried rice|1 cup|137|238|5.5|45|4.1|Carbs
Spanish rice|1 cup|198|216|4.4|41.6|3.8|Carbs
Quinoa, cooked|1 cup|185|222|8.1|39.4|3.6|Carbs
Couscous, cooked|1 cup|157|176|6|36.5|0.3|Carbs
Pasta, cooked|1 cup|140|220|8.1|43|1.3|Carbs
Whole wheat pasta, cooked|1 cup|140|208|8.4|42|2.4|Carbs
Ramen noodles, instant|1 package|85|371|8|53|14|Carbs
Oats, dry|1/2 cup|40|152|5.3|27|2.6|Carbs
Oatmeal, cooked with water|1 cup|234|158|5.9|27.4|3.2|Carbs
Cream of rice, dry|1/4 cup|45|167|2.8|37|0.2|Carbs
Grits, cooked|1 cup|242|143|3.4|31|0.5|Carbs
Granola|1/2 cup|61|298|9|32.5|14.7|Carbs
Corn flakes|1 cup|28|100|2|24|0.1|Carbs
Toasted oat cereal|1 cup|28|105|3.4|20.5|1.9|Carbs
White bread|1 slice|28|75|2.5|14|0.9|Carbs
Whole wheat bread|1 slice|32|81|4|13.7|1.1|Carbs
Sourdough bread|1 slice|50|136|5.4|26|1.2|Carbs
Bagel, plain|1 bagel|105|277|11|55|1.4|Carbs
English muffin|1 muffin|57|134|4.4|26.2|1|Carbs
Croissant|1 croissant|57|231|4.7|26.1|12|Carbs
Hamburger bun|1 bun|44|123|4.2|22|1.8|Carbs
Flour tortilla, 8 inch|1 tortilla|49|146|3.8|25|3.5|Carbs
Flour tortilla, burrito size|1 tortilla|71|214|5.7|35.5|5.4|Carbs
Corn tortilla|2 tortillas|48|105|2.7|21.4|1.4|Carbs
Low-carb tortilla|1 tortilla|45|70|5|17|3|Carbs
Pita bread|1 pita|60|165|5.5|33.4|0.7|Carbs
Naan|1 piece|90|262|8.7|45.4|5.1|Carbs
Dinner roll|1 roll|28|87|3|14.6|1.8|Carbs
Biscuit|1 biscuit|60|212|4.2|26.8|9.8|Carbs
Cornbread|1 piece|60|188|4.3|28.9|6|Carbs
Pancakes, plain|2 pancakes, 4 inch|76|173|4.9|21.5|7.4|Carbs
Waffle, frozen|2 waffles|70|190|4.6|29.6|6.2|Carbs
French toast|2 slices|130|298|10|32.5|14|Carbs
Rice cake|2 cakes|18|70|1.5|14.7|0.5|Carbs
Saltine crackers|5 crackers|15|62|1.4|11|1.3|Carbs
Potato, baked with skin|1 medium|173|161|4.3|36.6|0.2|Carbs
Sweet potato, baked|1 medium|114|103|2.3|23.6|0.2|Carbs
Mashed potatoes|1 cup|210|237|3.9|35.2|8.9|Carbs
French fries|1 medium|117|365|4|48|17|Carbs
Hash browns|1 cup|156|413|4.7|54.8|19.6|Carbs
Tater tots|10 pieces|86|160|1.7|23.4|7.3|Carbs
Mac and cheese|1 cup|198|376|13|47|15|Meals
Black beans, cooked|1/2 cup|86|114|7.6|20.4|0.5|Carbs
Pinto beans, cooked|1/2 cup|86|123|7.7|22.4|0.6|Carbs
Refried beans|1/2 cup|119|108|6.4|18|1.4|Carbs
Kidney beans, cooked|1/2 cup|89|112|7.7|20|0.4|Carbs
Chickpeas, cooked|1/2 cup|82|134|7.3|22.5|2.1|Carbs
Lentils, cooked|1/2 cup|99|115|8.9|20|0.4|Carbs
Baked beans|1/2 cup|127|119|6|26.9|0.5|Carbs
Hummus|2 tbsp|30|71|2.3|4.5|5.3|Fats
Banana|1 medium|118|105|1.3|27|0.4|Fruit
Apple|1 medium|182|95|0.5|25|0.3|Fruit
Orange|1 medium|131|62|1.2|15.4|0.2|Fruit
Strawberries|1 cup|152|49|1|11.7|0.5|Fruit
Blueberries|1 cup|148|84|1.1|21.5|0.5|Fruit
Raspberries|1 cup|123|64|1.5|14.7|0.8|Fruit
Grapes|1 cup|151|104|1.1|27.3|0.2|Fruit
Watermelon|1 cup|152|46|0.9|11.5|0.2|Fruit
Pineapple|1 cup|165|83|0.9|21.6|0.2|Fruit
Mango|1 cup|165|99|1.4|24.7|0.6|Fruit
Peach|1 medium|150|59|1.4|14.3|0.4|Fruit
Pear|1 medium|178|101|0.6|27|0.2|Fruit
Kiwi|1 fruit|69|42|0.8|10.1|0.4|Fruit
Grapefruit|1/2 fruit|123|52|0.9|13|0.2|Fruit
Cantaloupe|1 cup|160|54|1.3|13|0.3|Fruit
Cherries|1 cup|138|87|1.5|22|0.3|Fruit
Dates, medjool|2 dates|48|133|0.9|36|0.1|Fruit
Raisins|1/4 cup|41|123|1.3|32.5|0.2|Fruit
Applesauce, unsweetened|1/2 cup|122|51|0.2|13.8|0.1|Fruit
Avocado|1/2 fruit|100|160|2|8.5|14.7|Fats
Broccoli, cooked|1 cup|156|55|3.7|11.2|0.6|Vegetables
Green beans, cooked|1 cup|125|44|2.4|9.9|0.4|Vegetables
Asparagus, cooked|6 spears|90|20|2.2|3.7|0.2|Vegetables
Spinach, raw|2 cups|60|14|1.7|2.2|0.2|Vegetables
Kale, raw|2 cups|42|15|1.2|1.9|0.6|Vegetables
Romaine lettuce|2 cups|94|16|1.2|3.1|0.3|Vegetables
Side salad, no dressing|1 bowl|100|22|1.2|4.5|0.2|Vegetables
Carrots, raw|1 cup|128|52|1.2|12.3|0.3|Vegetables
Bell pepper|1 medium|119|31|1.2|7.2|0.4|Vegetables
Tomato|1 medium|123|22|1.1|4.8|0.2|Vegetables
Cucumber|1 cup|104|16|0.7|3.8|0.1|Vegetables
Onion|1/2 cup|80|32|0.9|7.5|0.1|Vegetables
Mushrooms, raw|1 cup|70|15|2.2|2.3|0.2|Vegetables
Zucchini, cooked|1 cup|180|27|2.1|4.8|0.6|Vegetables
Cauliflower, cooked|1 cup|124|29|2.3|5.1|0.6|Vegetables
Cauliflower rice|1 cup|113|25|2|5|0.2|Vegetables
Brussels sprouts, cooked|1 cup|156|56|4|11|0.8|Vegetables
Corn, cooked|1 cup|149|143|5|31|2.2|Vegetables
Corn on the cob|1 ear|103|99|3.5|22|1.5|Vegetables
Peas, cooked|1/2 cup|80|67|4.3|12.5|0.2|Vegetables
Mixed vegetables, cooked|1 cup|182|118|5.2|23.8|0.3|Vegetables
Coleslaw|1/2 cup|95|145|0.9|14|9.6|Vegetables
Peanut butter|2 tbsp|32|188|7.7|7.7|16|Fats
Almond butter|2 tbsp|32|196|6.7|6|17.8|Fats
Almonds|1 oz|28|164|6|6.1|14.2|Fats
Peanuts, roasted|1 oz|28|166|6.9|6|14.1|Fats
Cashews|1 oz|28|157|5.2|8.6|12.4|Fats
Walnuts|1 oz|28|185|4.3|3.9|18.5|Fats
Pistachios, shelled|1 oz|28|159|5.7|7.7|12.9|Fats
Mixed nuts|1 oz|28|172|4.9|7|15.3|Fats
Trail mix|1/4 cup|38|173|5.2|16.8|11|Fats
Chia seeds|1 tbsp|12|58|2|5|3.7|Fats
Sunflower seeds|1 oz|28|165|5.5|6.8|14.1|Fats
Olive oil|1 tbsp|14|119|0|0|13.5|Fats
Butter|1 tbsp|14|102|0.1|0|11.5|Fats
Cooking spray|1 second|1|8|0|0|0.9|Fats
Coconut oil|1 tbsp|14|121|0|0|13.5|Fats
Mayonnaise|1 tbsp|14|94|0.1|0.1|10.3|Sauces
Ranch dressing|2 tbsp|30|129|0.4|1.8|13.4|Sauces
Italian dressing|2 tbsp|29|71|0.1|3.6|6.2|Sauces
Caesar dressing|2 tbsp|29|159|0.6|1|17|Sauces
Ketchup|1 tbsp|17|17|0.2|4.7|0|Sauces
Mustard|1 tsp|5|3|0.2|0.3|0.2|Sauces
Barbecue sauce|2 tbsp|35|60|0.3|14.3|0.2|Sauces
Hot sauce|1 tsp|5|1|0|0.1|0|Sauces
Soy sauce|1 tbsp|16|8|1.3|0.8|0.1|Sauces
Salsa|1/4 cup|65|19|1|4.3|0.1|Sauces
Guacamole|1/4 cup|60|93|1.2|5|8.5|Sauces
Queso dip|1/4 cup|60|110|5|5|8|Sauces
Marinara sauce|1/2 cup|129|66|1.8|10.3|1.9|Sauces
Alfredo sauce|1/4 cup|61|110|2|3|10|Sauces
Honey|1 tbsp|21|64|0.1|17.3|0|Sauces
Maple syrup|2 tbsp|40|104|0|26.8|0|Sauces
Jam|1 tbsp|20|56|0.1|13.8|0|Sauces
Sugar|1 tsp|4|16|0|4.2|0|Sauces
Cheeseburger, single patty|1 burger|150|400|21|33|20|Meals
Hamburger, plain|1 burger|110|290|15|32|11.5|Meals
Double cheeseburger|1 burger|200|560|34|35|32|Meals
Hot dog with bun|1 hot dog|98|290|10.4|24|17|Meals
Pizza, cheese|1 slice|107|285|12.2|35.7|10.4|Meals
Pizza, pepperoni|1 slice|111|313|13|35.5|13.2|Meals
Burrito, beef and bean|1 large|300|650|32|75|25|Meals
Burrito bowl, chicken|1 bowl|480|665|44|69|23|Meals
Chicken quesadilla|1 quesadilla|180|530|28|40|28|Meals
Beef taco, crunchy|1 taco|78|170|8|13|10|Meals
Street taco, steak|1 taco|85|150|10|14|6|Meals
Nachos with cheese|1 plate|200|610|16|64|33|Meals
Chicken fajitas, with 2 tortillas|1 plate|320|520|40|48|19|Meals
Chicken nuggets|6 pieces|96|285|14.5|17|17.5|Meals
Chicken tenders, fried|3 pieces|150|410|29|25|21.5|Meals
Fried chicken sandwich|1 sandwich|200|520|28|46|25|Meals
Grilled chicken sandwich|1 sandwich|200|380|37|42|7|Meals
Turkey sandwich|1 sandwich|200|360|26|38|11|Meals
Peanut butter and jelly sandwich|1 sandwich|110|390|13.5|49|17|Meals
Grilled cheese sandwich|1 sandwich|120|380|14|30|22.5|Meals
Breakfast sandwich, egg and sausage|1 sandwich|165|450|20|31|27.5|Meals
Breakfast burrito|1 burrito|200|450|20|38|24|Meals
Submarine sandwich, turkey|6 inch|225|330|22|47|5.5|Meals
Chicken Caesar salad|1 bowl|300|470|36|15|29.5|Meals
Spaghetti with meat sauce|1 cup|248|329|18|38|11.5|Meals
Lasagna with meat|1 piece|230|390|25|34|17|Meals
Chicken Alfredo pasta|1 cup|250|460|26|37|23|Meals
Beef chili with beans|1 cup|250|290|20|27|11|Meals
Chicken noodle soup|1 cup|240|75|4|9|2.4|Meals
Tomato soup|1 cup|248|90|2|20|0.7|Meals
Beef stew|1 cup|250|235|17|18|10.5|Meals
Chicken stir fry|1 cup|240|250|24|16|10|Meals
Orange chicken|1 cup|160|420|23|45|16.5|Meals
Beef and broccoli|1 cup|220|250|20|14|13|Meals
Lo mein|1 cup|200|310|11|41|11.5|Meals
Sushi roll, California|8 pieces|200|260|7.5|38|8.5|Meals
Poke bowl with rice|1 bowl|450|600|35|75|17|Meals
Pad thai|1 cup|200|360|15|46|13|Meals
Chicken tikka masala|1 cup|240|330|26|15|18.5|Meals
Gyro|1 sandwich|250|590|28|48|31|Meals
Fish tacos|2 tacos|220|440|22|40|21.5|Meals
Buffalo wings|6 wings|190|560|41|5|41.5|Meals
Mozzarella sticks|4 sticks|110|360|15|28|21|Meals
Onion rings|1 serving|90|300|4|35|16|Meals
Potato chips|1 oz|28|152|2|15|10|Snacks
Tortilla chips|1 oz|28|140|2|19|6.5|Snacks
Pretzels|1 oz|28|108|2.9|22.5|0.7|Snacks
Popcorn, air popped|3 cups|24|93|3|18.7|1.1|Snacks
Popcorn, buttered|3 cups|33|170|3|18.5|9.8|Snacks
Cheese crackers|1 oz|28|140|3|17|6.5|Snacks
Granola bar|1 bar|42|190|3|29|7|Snacks
Fruit snacks|1 pouch|23|80|0.5|19|0|Snacks
Dark chocolate|1 oz|28|170|2.2|13|12|Sweets
Milk chocolate|1 bar|43|235|3.3|26|13|Sweets
Chocolate chip cookie|1 medium|30|148|1.5|19.5|7.4|Sweets
Brownie|1 square|56|227|2.7|36|9.1|Sweets
Glazed donut|1 donut|60|253|4|30|14|Sweets
Blueberry muffin|1 muffin|113|426|5.3|61|18|Sweets
Cheesecake|1 slice|125|401|6.9|31.9|28.1|Sweets
Chocolate cake with frosting|1 slice|95|352|3.9|51.9|15.6|Sweets
Apple pie|1 slice|125|296|2.4|42.5|13.8|Sweets
Water|1 bottle|500|0|0|0|0|Drinks
Coffee, black|1 cup|237|2|0.3|0|0|Drinks
Latte, 2% milk|16 oz|480|190|12.5|19|7|Drinks
Iced coffee with cream and sugar|16 oz|480|140|1.5|22|5.2|Drinks
Tea, unsweetened|1 cup|237|2|0|0.7|0|Drinks
Sweet tea|16 oz|480|180|0|45|0|Drinks
Cola|12 oz can|368|155|0|38.5|0.3|Drinks
Diet soda|12 oz can|355|0|0|0|0|Drinks
Orange juice|1 cup|248|112|1.7|25.8|0.5|Drinks
Apple juice|1 cup|248|114|0.2|28|0.3|Drinks
Lemonade|1 cup|248|99|0.2|26|0.1|Drinks
Sports drink|20 oz|591|140|0|36|0|Drinks
Energy drink, regular|16 oz|473|220|2|54|0|Drinks
Energy drink, sugar free|16 oz|473|15|1|2|0|Drinks
Coconut water|1 cup|240|46|1.7|8.9|0.5|Drinks
Smoothie, fruit|16 oz|480|270|4|63|1.5|Drinks
Milkshake, vanilla|16 oz|400|530|15|75|19.5|Drinks
`;
/* grams of fiber per serving; foods not listed have none */
const FIBER = Object.fromEntries(`Deli turkey 0;Beef jerky 0.5;Tofu, firm 2.6;Tempeh 7;Edamame, shelled 8;Seitan 0.5;Veggie burger patty 3.4;Whey protein powder 0.5;Plant protein powder 2;Protein bar 7;Protein shake, ready to drink 1;Chocolate milk, low fat 1.3;Oat milk 2;Soy milk, unsweetened 1.2;Almond milk, unsweetened 0.5;Ice cream, vanilla 0.6;White rice, cooked 0.6;Brown rice, cooked 3.5;Jasmine rice, cooked 0.6;Fried rice 1.4;Spanish rice 2.5;Quinoa, cooked 5.2;Couscous, cooked 2.2;Pasta, cooked 2.5;Whole wheat pasta, cooked 5.5;Ramen noodles, instant 2;Oats, dry 4;Oatmeal, cooked with water 4;Cream of rice, dry 0.3;Grits, cooked 2;Granola 5.4;Corn flakes 0.9;Toasted oat cereal 2.8;White bread 0.8;Whole wheat bread 1.9;Sourdough bread 1.1;Bagel, plain 2.4;English muffin 1.5;Croissant 1.5;Hamburger bun 0.9;Flour tortilla, 8 inch 1.7;Flour tortilla, burrito size 2.5;Corn tortilla 3;Low-carb tortilla 11;Pita bread 1.3;Naan 2;Dinner roll 0.6;Biscuit 0.9;Cornbread 1.4;Pancakes, plain 0.9;Waffle, frozen 1.5;French toast 1.4;Rice cake 0.8;Saltine crackers 0.4;Potato, baked with skin 3.8;Sweet potato, baked 3.8;Mashed potatoes 3.2;French fries 4.4;Hash browns 5;Tater tots 1.7;Mac and cheese 2;Black beans, cooked 7.5;Pinto beans, cooked 7.7;Refried beans 6;Kidney beans, cooked 5.7;Chickpeas, cooked 6.2;Lentils, cooked 7.8;Baked beans 5.2;Hummus 1.8;Banana 3.1;Apple 4.4;Orange 3.1;Strawberries 3;Blueberries 3.6;Raspberries 8;Grapes 1.4;Watermelon 0.6;Pineapple 2.3;Mango 2.6;Peach 2.3;Pear 5.5;Kiwi 2.1;Grapefruit 2;Cantaloupe 1.4;Cherries 2.9;Dates, medjool 3.2;Raisins 1.5;Applesauce, unsweetened 1.3;Avocado 6.7;Broccoli, cooked 5.1;Green beans, cooked 4;Asparagus, cooked 1.8;Spinach, raw 1.3;Kale, raw 1.7;Romaine lettuce 2;Side salad, no dressing 1.8;Carrots, raw 3.6;Bell pepper 2.5;Tomato 1.5;Cucumber 0.5;Onion 1.4;Mushrooms, raw 0.7;Zucchini, cooked 1.8;Cauliflower, cooked 2.9;Cauliflower rice 2;Brussels sprouts, cooked 4.1;Corn, cooked 3.6;Corn on the cob 2.5;Peas, cooked 4.4;Mixed vegetables, cooked 8;Coleslaw 1.6;Peanut butter 1.6;Almond butter 3.3;Almonds 3.5;Peanuts, roasted 2.4;Cashews 0.9;Walnuts 1.9;Pistachios, shelled 2.9;Mixed nuts 2;Trail mix 2;Chia seeds 4.1;Sunflower seeds 3.1;Barbecue sauce 0.3;Salsa 1.2;Guacamole 4;Marinara sauce 2.3;Alfredo sauce 0.3;Jam 0.2;Cheeseburger, single patty 1.5;Hamburger, plain 1.5;Double cheeseburger 2;Hot dog with bun 1;Pizza, cheese 2.5;Pizza, pepperoni 2.5;Burrito, beef and bean 11;Burrito bowl, chicken 11;Chicken quesadilla 3;Beef taco, crunchy 3;Street taco, steak 2;Nachos with cheese 7;Chicken fajitas, with 2 tortillas 6;Chicken nuggets 1;Chicken tenders, fried 1.5;Fried chicken sandwich 2;Grilled chicken sandwich 2.5;Turkey sandwich 4;Peanut butter and jelly sandwich 4;Grilled cheese sandwich 1.8;Breakfast sandwich, egg and sausage 1.5;Breakfast burrito 3;Submarine sandwich, turkey 4;Chicken Caesar salad 4;Spaghetti with meat sauce 4;Lasagna with meat 3;Chicken Alfredo pasta 2;Beef chili with beans 7.5;Chicken noodle soup 1;Tomato soup 1.5;Beef stew 3;Chicken stir fry 3.5;Orange chicken 1.5;Beef and broccoli 3;Lo mein 3;Sushi roll, California 3.6;Poke bowl with rice 4;Pad thai 2.5;Chicken tikka masala 3;Gyro 3;Fish tacos 5;Buffalo wings 0.5;Mozzarella sticks 1.5;Onion rings 2;Potato chips 1.2;Tortilla chips 1.5;Pretzels 0.9;Popcorn, air popped 3.5;Popcorn, buttered 3.3;Cheese crackers 0.7;Granola bar 2;Dark chocolate 3.1;Milk chocolate 1.5;Chocolate chip cookie 0.7;Brownie 1.2;Glazed donut 0.7;Blueberry muffin 1.3;Cheesecake 0.5;Chocolate cake with frosting 2.7;Apple pie 2;Orange juice 0.5;Apple juice 0.5;Lemonade 0;Coconut water 2.6;Smoothie, fruit 4;Milkshake, vanilla 0.5`.split(';').map(s => { const i = s.lastIndexOf(' '); return [s.slice(0, i), +s.slice(i + 1)]; }));
const FOODS = FOODS_SRC.trim().split('\n').map(l => { const [name, serv, g, k, p, c, f, group] = l.split('|'); return { id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), name, serv, g: +g, k: +k, p: +p, c: +c, f: +f, fb: FIBER[name] || 0, group }; });

/* ---- plan: Mifflin-St Jeor resting energy × activity, then a surplus or deficit ---- */
const ACTIVITY = [['sit', 'Mostly sitting', 1.2, 'Desk job, little exercise'], ['light', 'Lightly active', 1.375, 'Train 1 to 3 days a week'], ['mod', 'Active', 1.55, 'Train 3 to 5 days, or on your feet all day'], ['very', 'Very active', 1.725, 'Train hard 6 or more days, or a physical job plus training']];
const GOALS = { cut: 'Lose fat', keep: 'Maintain', bulk: 'Build muscle' };
const KCAL_LB = 3500;
function makePlan(p) {
  const rest = 10 * p.w + 6.25 * p.h - 5 * p.age + (p.sex === 'm' ? 5 : -161);
  const maint = Math.round(rest * ACTIVITY.find(a => a[0] === p.act)[2]);
  const floor = p.sex === 'm' ? 1500 : 1200;
  let adj = p.goal === 'keep' ? 0 : Math.round(p.rate * KCAL_LB / 7) * (p.goal === 'cut' ? -1 : 1);
  let floored = false;
  if (maint + adj < floor && adj < 0) { adj = Math.min(0, floor - maint); floored = true; }
  const k = p.kcal || maint + adj;
  /* protein 0.8 g per lb (capped at 220 g), 27% of calories from fat, the rest carbs */
  const pr = p.p ?? Math.round(Math.min(220, p.w * 2.2046 * .8, k * .4 / 4)), f = p.f ?? Math.round(k * .27 / 9), c = p.c ?? Math.max(0, Math.round((k - pr * 4 - f * 9) / 4));
  return { rest: Math.round(rest), maint, adj, k, p: pr, c, f, floored, custom: !!p.kcal };
}
const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
const sumFood = l => l.reduce((a, e) => { for (const k of ['k', 'p', 'c', 'f']) a[k] += e[k] * e.qty; return a; }, { k: 0, p: 0, c: 0, f: 0 });
const fid = v => /^[\w-]{1,80}$/.test(v) ? v : Math.random().toString(36).slice(2, 12);
const fnum = (v, max) => { v = Number(v); return Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : 0; };
/* fiber g, sugar g, sodium mg: kept only when known */
const extras = f => Object.fromEntries([['fb', 500], ['sg', 1000], ['na', 50000]].filter(([k]) => f[k] != null && f[k] !== '').map(([k, m]) => [k, fnum(f[k], m)]));
/* totals of those, with how many entries had no value */
const sumExtra = l => Object.fromEntries(['fb', 'sg', 'na'].map(k => { const h = l.filter(e => e[k] != null); return [k, { v: h.reduce((a, e) => a + e[k] * e.qty, 0), has: h.length, miss: l.length - h.length }]; }));
const cleanFood = f => ({ id: fid(f.id), name: String(f.name || 'Food').slice(0, 120), serv: String(f.serv || '1 serving').slice(0, 60), g: fnum(f.g, 5000), k: fnum(f.k, 10000), p: fnum(f.p, 1000), c: fnum(f.c, 1000), f: fnum(f.f, 1000), ...extras(f), custom: true, archived: !!f.archived });
const cleanDay = d => ({ entries: (Array.isArray(d.entries) ? d.entries : []).map(e => ({ ...cleanFood(e), custom: undefined, archived: undefined, food: e.food ? fid(e.food) : null, meal: fnum(Math.round(e.meal), 3), qty: fnum(e.qty, 100) || 1, at: fnum(e.at, 1e14) })) });
const cleanPlan = p => ({ sex: p.sex === 'f' ? 'f' : 'm', age: Math.max(18, fnum(p.age, 100)), h: Math.max(90, fnum(p.h, 250)), w: Math.max(30, fnum(p.w, 400)), act: ACTIVITY.some(a => a[0] === p.act) ? p.act : 'light', goal: GOALS[p.goal] ? p.goal : 'keep', rate: fnum(p.rate, 2) || 1, kcal: p.kcal ? fnum(p.kcal, 10000) : null, ...Object.fromEntries(['p', 'c', 'f'].filter(k => p[k] != null).map(k => [k, fnum(p[k], 2000)])) });
if (typeof module !== 'undefined') module.exports = { FOODS, FIBER, sumExtra, makePlan, sumFood, cleanDay, cleanPlan, cleanFood, ACTIVITY };
