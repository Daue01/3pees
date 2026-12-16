-- Store full product family, tagline, pack size, and details in PostgreSQL so admin owns every storefront field.
ALTER TABLE threepees.products
  ADD COLUMN IF NOT EXISTS family TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS lead TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS case_pack INTEGER,
  ADD COLUMN IF NOT EXISTS details JSONB NOT NULL DEFAULT '{}'::jsonb;

DO $case_pack_chk$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'products_case_pack_check'
      AND conrelid = 'threepees.products'::regclass
  ) THEN
    ALTER TABLE threepees.products
      ADD CONSTRAINT products_case_pack_check
      CHECK (case_pack IS NULL OR case_pack > 0);
  END IF;
END;
$case_pack_chk$;

UPDATE threepees.products SET family = 'parboiled-rice-1kg', lead = 'For your Sunday jollof, fried rice or everyday rice and stew.', case_pack = NULL, details = '{"uses":["Jollof rice","Fried rice","White rice and stew","Coconut rice"],"usesTitle":"What Can You Make?","origin":"Nigeria"}'::jsonb, description = CASE WHEN description IN ('', 'For your Sunday jollof, fried rice or everyday rice and stew.') THEN 'There’s always room for rice in the kitchen.

Whether it’s Sunday jollof, fried rice or a simple pot of rice and stew, 3Pees Parboiled Rice is for the meals you enjoy every day.

And when you’re thinking of what to give, why not something people will actually use? It’s a practical choice for wedding souvenirs, gift bags, food hampers, staff appreciation gifts and other special occasions.' ELSE description END WHERE id = 'parboiled-rice-1kg' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'parboiled-rice-1kg', lead = 'For your Sunday jollof, fried rice or everyday rice and stew.', case_pack = NULL, details = '{"uses":["Jollof rice","Fried rice","White rice and stew","Coconut rice"],"usesTitle":"What Can You Make?","origin":"Nigeria"}'::jsonb, description = CASE WHEN description IN ('', 'For your Sunday jollof, fried rice or everyday rice and stew.') THEN 'There’s always room for rice in the kitchen.

Whether it’s Sunday jollof, fried rice or a simple pot of rice and stew, 3Pees Parboiled Rice is for the meals you enjoy every day.

And when you’re thinking of what to give, why not something people will actually use? It’s a practical choice for wedding souvenirs, gift bags, food hampers, staff appreciation gifts and other special occasions.' ELSE description END WHERE id = 'parboiled-rice-2kg' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'brown-beans-1kg', lead = 'Clean, pre-picked brown beans. Less time sorting, more time cooking.', case_pack = NULL, details = '{"uses":["Beans porridge","Moi Moi","Akara","Beans and plantain","Ewa Agoyin"],"usesTitle":"What Can You Make?","related":["palm-oil-500ml","pepper-relish-450g","parboiled-rice-1kg"]}'::jsonb, description = CASE WHEN description IN ('', 'Clean, pre-picked brown beans. Less time sorting, more time cooking.') THEN 'There’s always something good you can make with beans and nobody enjoys spending time picking beans before cooking.

That’s why 3Pees Brown Beans comes pre-picked and cleaned, so you can spend less time sorting and get straight to preparing your favourite meals.

Whether you’re cooking beans porridge, making moi moi, frying akara or enjoying beans with plantain, 3Pees Brown Beans is an everyday staple for your kitchen.

And if you’re putting together wedding souvenirs, gift bags, food hampers or staff appreciation packages, why not include something people will actually use? A bag of beans makes a practical addition to any food gift.' ELSE description END WHERE id = 'brown-beans-1kg' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'brown-beans-1kg', lead = 'Clean, pre-picked brown beans. Less time sorting, more time cooking.', case_pack = NULL, details = '{"uses":["Beans porridge","Moi Moi","Akara","Beans and plantain","Ewa Agoyin"],"usesTitle":"What Can You Make?","related":["palm-oil-500ml","pepper-relish-450g","parboiled-rice-1kg"]}'::jsonb, description = CASE WHEN description IN ('', 'Clean, pre-picked brown beans. Less time sorting, more time cooking.') THEN 'There’s always something good you can make with beans and nobody enjoys spending time picking beans before cooking.

That’s why 3Pees Brown Beans comes pre-picked and cleaned, so you can spend less time sorting and get straight to preparing your favourite meals.

Whether you’re cooking beans porridge, making moi moi, frying akara or enjoying beans with plantain, 3Pees Brown Beans is an everyday staple for your kitchen.

And if you’re putting together wedding souvenirs, gift bags, food hampers or staff appreciation packages, why not include something people will actually use? A bag of beans makes a practical addition to any food gift.' ELSE description END WHERE id = 'brown-beans-2kg' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'ofada-brown-rice-1kg', lead = 'For that proper plate of Ofada rice and ayamase, just the way you like it.', case_pack = NULL, details = '{"uses":["Ofada Rice & Ayamase","Ofada Rice & Pepper Stew","Ofada Rice & Fish Stew","Ofada Rice & Vegetable Sauce"],"usesTitle":"What Can You Make?","related":["palm-oil-500ml","pepper-relish-450g","crushed-tomatoes-450g"],"origin":"Nigeria"}'::jsonb, description = CASE WHEN description IN ('', 'For that proper plate of Ofada rice and ayamase, just the way you like it.') THEN 'There’s something special about a good plate of Ofada rice.

Known for its distinct aroma and rich, local taste, Ofada rice has been enjoyed in Nigerian homes for generations.

Named after the Ofada community in Ogun State, 3Pees Ofada Brown Rice is grown right here in Nigeria, bringing you that familiar local rice experience.

Enjoy it with ayamase, pepper sauce or your favourite stew.

And if you’re putting together wedding souvenirs, gift bags, food hampers or staff appreciation packages, why not include something proudly Nigerian that people can actually use?' ELSE description END WHERE id = 'ofada-brown-rice-1kg' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'ofada-brown-rice-1kg', lead = 'For that proper plate of Ofada rice and ayamase, just the way you like it.', case_pack = NULL, details = '{"uses":["Ofada Rice & Ayamase","Ofada Rice & Pepper Stew","Ofada Rice & Fish Stew","Ofada Rice & Vegetable Sauce"],"usesTitle":"What Can You Make?","related":["palm-oil-500ml","pepper-relish-450g","crushed-tomatoes-450g"],"origin":"Nigeria"}'::jsonb, description = CASE WHEN description IN ('', 'For that proper plate of Ofada rice and ayamase, just the way you like it.') THEN 'There’s something special about a good plate of Ofada rice.

Known for its distinct aroma and rich, local taste, Ofada rice has been enjoyed in Nigerian homes for generations.

Named after the Ofada community in Ogun State, 3Pees Ofada Brown Rice is grown right here in Nigeria, bringing you that familiar local rice experience.

Enjoy it with ayamase, pepper sauce or your favourite stew.

And if you’re putting together wedding souvenirs, gift bags, food hampers or staff appreciation packages, why not include something proudly Nigerian that people can actually use?' ELSE description END WHERE id = 'ofada-brown-rice-2kg' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'white-garri-1kg', lead = 'For your favourite soup and a good old bowl of soaked garri.', case_pack = NULL, details = '{"uses":["Eba with Egusi Soup","Eba with Okra Soup","Eba with Efo Riro","Eba with Ogbono Soup","Soaked Garri with Groundnuts, Milk or Sugar"],"usesTitle":"What Can You Make?","related":["brown-beans-1kg","palm-oil-500ml","pepper-relish-450g"]}'::jsonb, description = CASE WHEN description IN ('', 'For your favourite soup and a good old bowl of soaked garri.') THEN 'Some days, it’s hot eba with your favourite soup. Other days, it’s soaked garri with cold water and groundnuts.

Whichever way you enjoy yours, 3Pees White Garri is an everyday staple worth having in your kitchen.

And if you know your garri, you know the little things matter: clean, dry grains, good texture and how it turns out when you make eba.

Putting together wedding souvenirs, food hampers, gift bags or staff appreciation packages? Garri is also a practical addition to a food gift.' ELSE description END WHERE id = 'white-garri-1kg' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'white-garri-1kg', lead = 'For your favourite soup and a good old bowl of soaked garri.', case_pack = NULL, details = '{"uses":["Eba with Egusi Soup","Eba with Okra Soup","Eba with Efo Riro","Eba with Ogbono Soup","Soaked Garri with Groundnuts, Milk or Sugar"],"usesTitle":"What Can You Make?","related":["brown-beans-1kg","palm-oil-500ml","pepper-relish-450g"]}'::jsonb, description = CASE WHEN description IN ('', 'For your favourite soup and a good old bowl of soaked garri.') THEN 'Some days, it’s hot eba with your favourite soup. Other days, it’s soaked garri with cold water and groundnuts.

Whichever way you enjoy yours, 3Pees White Garri is an everyday staple worth having in your kitchen.

And if you know your garri, you know the little things matter: clean, dry grains, good texture and how it turns out when you make eba.

Putting together wedding souvenirs, food hampers, gift bags or staff appreciation packages? Garri is also a practical addition to a food gift.' ELSE description END WHERE id = 'white-garri-2kg' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'white-flour-1kg', lead = 'For your homemade pancakes, chin chin, puff-puff and other kitchen favourites.', case_pack = NULL, details = '{"uses":["Pancakes","Puff-Puff","Chin Chin","Buns","Meat Pie Pastry"],"usesTitle":"What Can You Make?","related":["oat-flour-500g","dates-powder-150g","groundnuts-oil-500ml"]}'::jsonb, description = CASE WHEN description IN ('', 'For your homemade pancakes, chin chin, puff-puff and other kitchen favourites.') THEN 'From making pancakes for breakfast to frying a fresh batch of chin chin or puff-puff, there’s always something you can make with flour.

Whether you’re baking for your family, trying a new recipe or preparing something for your customers, 3Pees White Flour is a kitchen staple worth having around.

And if you’re putting together wedding souvenirs, gift bags, food hampers or staff appreciation packages, a bag of flour is something people can put to good use.' ELSE description END WHERE id = 'white-flour-1kg' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'white-flour-1kg', lead = 'For your homemade pancakes, chin chin, puff-puff and other kitchen favourites.', case_pack = NULL, details = '{"uses":["Pancakes","Puff-Puff","Chin Chin","Buns","Meat Pie Pastry"],"usesTitle":"What Can You Make?","related":["oat-flour-500g","dates-powder-150g","groundnuts-oil-500ml"]}'::jsonb, description = CASE WHEN description IN ('', 'For your homemade pancakes, chin chin, puff-puff and other kitchen favourites.') THEN 'From making pancakes for breakfast to frying a fresh batch of chin chin or puff-puff, there’s always something you can make with flour.

Whether you’re baking for your family, trying a new recipe or preparing something for your customers, 3Pees White Flour is a kitchen staple worth having around.

And if you’re putting together wedding souvenirs, gift bags, food hampers or staff appreciation packages, a bag of flour is something people can put to good use.' ELSE description END WHERE id = 'white-flour-2kg' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'oat-flour-500g', lead = 'For your oat pancakes, favourite baked treats and a good plate of oat swallow.', case_pack = NULL, details = '{"uses":["Oat Pancakes","Oat Swallow","Banana Oat Muffins","Oat Cookies","Oat Waffles"],"usesTitle":"What Can You Make?","related":["dates-powder-150g","white-flour-1kg","groundnuts-oil-500ml"]}'::jsonb, description = CASE WHEN description IN ('', 'For your oat pancakes, favourite baked treats and a good plate of oat swallow.') THEN 'Love making meals with oats but don’t always feel like bringing out the blender?

3Pees Oat Flour takes that extra step off your hands. Whether you’re making pancakes for breakfast, oat swallow with your favourite soup or trying a new baking recipe, it’s already ground and ready for you to mix.

And it’s from a Nigerian-owned food brand, bringing you another way to enjoy oats in the meals you already love.

Putting together food hampers, wedding gift bags or staff appreciation packages? It’s also a useful addition for anyone who enjoys cooking or baking.' ELSE description END WHERE id = 'oat-flour-500g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'quick-oat-500g', lead = 'For busy mornings when you still want a good breakfast.', case_pack = NULL, details = '{"uses":["Creamy Oat Porridge","Overnight Oats","Banana Oat Pancakes","Baked Oats","Oat Cookies"],"usesTitle":"What Can You Make?","related":["oat-flour-500g","dates-powder-150g","whole-dates-250g"]}'::jsonb, description = CASE WHEN description IN ('', 'For busy mornings when you still want a good breakfast.') THEN 'Some mornings, you just want breakfast without spending too much time in the kitchen.

That’s where 3Pees Quick Oats comes in. Quick to cook, with a soft, creamy texture, it’s an easy choice for your morning bowl of oats.

Enjoy it with milk, bananas, dates or your favourite toppings. You can even use it for overnight oats, pancakes and baked treats.

And the best part? It’s from a Nigerian-owned food brand, giving you another everyday option for your breakfast table.

Putting together food hampers, wedding gift bags or staff appreciation packages? It’s also a practical addition for anyone who enjoys a good breakfast.' ELSE description END WHERE id = 'quick-oat-500g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'crushed-tomatoes-450g', lead = 'Skip the chopping and blending. Get straight to cooking.', case_pack = NULL, details = '{"uses":["Nigerian Tomato Stew","Jollof Rice","Spaghetti Sauce","Egg Sauce","Jollof Spaghetti"],"usesTitle":"What Can You Make?","related":["parboiled-rice-1kg","pepper-relish-450g","groundnuts-oil-500ml"]}'::jsonb, description = CASE WHEN description IN ('', 'Skip the chopping and blending. Get straight to cooking.') THEN 'You know how making stew starts with washing, chopping and blending tomatoes before you even start cooking?

We’ve taken care of that part.

3Pees Crushed Tomatoes is made from real tomatoes, already crushed and ready for your pot. With no added preservatives, it’s an easy way to get started on your favourite meals without all the tomato prep.

Whether it’s Sunday jollof, a pot of stew or spaghetti sauce, you’ve got one less thing to do in the kitchen.

And if you’re putting together food hampers, wedding gift bags or staff appreciation packages, it’s a useful addition for anyone who loves to cook.' ELSE description END WHERE id = 'crushed-tomatoes-450g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'pepper-relish-450g', lead = 'All that pepper prep? Already done.', case_pack = NULL, details = '{"uses":["Fried Yam with Pepper Relish","Indomie Noodles with Pepper Relish","Grilled Chicken","Gizdodo","Fried Plantain with Pepper Relish"],"usesTitle":"What Can You Make?","related":["white-garri-1kg","palm-oil-500ml","ofada-brown-rice-1kg"]}'::jsonb, description = CASE WHEN description IN ('', 'All that pepper prep? Already done.') THEN 'Sometimes, all your food needs is a little pepper. But who wants to start chopping and blending just for that?

With 3Pees Pepper Relish, that part is already taken care of. The peppers are prepared and pickled, giving you a peppery, tangy addition to your favourite meals without starting from scratch.

Enjoy it with fried yam, mix it into your noodles or pair it with grilled chicken and gizdodo.

And if you’re putting together food hampers, wedding gift bags or staff appreciation packages, it’s a lovely addition for someone who enjoys a little pepper with their food.' ELSE description END WHERE id = 'pepper-relish-450g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'groundnuts-oil-500ml', lead = 'For your stews, fried plantain and everyday cooking, with that familiar kulikuli aroma.', case_pack = NULL, details = '{"uses":["Nigerian Tomato Stew","Fried Plantain (Dodo)","Fried Yam","Fried Rice","Vegetable Sauce","Akara"],"usesTitle":"What Can You Make?","related":["crushed-tomatoes-450g","pepper-relish-450g","parboiled-rice-1kg"]}'::jsonb, description = CASE WHEN description IN ('', 'For your stews, fried plantain and everyday cooking, with that familiar kulikuli aroma.') THEN 'If you’ve cooked with kulikuli oil before, you know that familiar groundnut aroma.

3Pees Groundnut Oil brings that traditional flavour to your everyday cooking. Whether you’re frying plantain, making a pot of stew or preparing your favourite Nigerian dishes, it’s an oil you can use in different ways.

Made from groundnuts, it brings a familiar taste of Nigerian cooking into your kitchen.

And if you’re putting together wedding souvenirs, food hampers, gift bags or staff appreciation packages, a bottle of groundnut oil is something people can actually use.' ELSE description END WHERE id = 'groundnuts-oil-500ml' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'groundnuts-oil-500ml', lead = 'For your stews, fried plantain and everyday cooking, with that familiar kulikuli aroma.', case_pack = NULL, details = '{"uses":["Nigerian Tomato Stew","Fried Plantain (Dodo)","Fried Yam","Fried Rice","Vegetable Sauce","Akara"],"usesTitle":"What Can You Make?","related":["crushed-tomatoes-450g","pepper-relish-450g","parboiled-rice-1kg"]}'::jsonb, description = CASE WHEN description IN ('', 'For your stews, fried plantain and everyday cooking, with that familiar kulikuli aroma.') THEN 'If you’ve cooked with kulikuli oil before, you know that familiar groundnut aroma.

3Pees Groundnut Oil brings that traditional flavour to your everyday cooking. Whether you’re frying plantain, making a pot of stew or preparing your favourite Nigerian dishes, it’s an oil you can use in different ways.

Made from groundnuts, it brings a familiar taste of Nigerian cooking into your kitchen.

And if you’re putting together wedding souvenirs, food hampers, gift bags or staff appreciation packages, a bottle of groundnut oil is something people can actually use.' ELSE description END WHERE id = 'groundnuts-oil-1l' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'palm-oil-500ml', lead = 'For your favourite Nigerian soups, stews and that familiar palm oil taste.', case_pack = NULL, details = '{"uses":["Egusi Soup","Efo Riro","Okra Soup","Beans Porridge","Ofada Stew (Ayamase)","Vegetable Sauce"],"usesTitle":"What Can You Make?","related":["groundnuts-oil-500ml","brown-beans-1kg","ofada-brown-rice-1kg","pepper-relish-450g"]}'::jsonb, description = CASE WHEN description IN ('', 'For your favourite Nigerian soups, stews and that familiar palm oil taste.') THEN 'You shouldn’t have to wonder what’s been added to your palm oil.

With 3Pees Palm Oil, there’s no added colouring. Just that familiar palm oil taste for the soups, stews and everyday meals you love.

From your favourite egusi soup and efo riro to beans porridge and everyday stews, it brings that familiar palm oil flavour to the table.

And if you’re putting together wedding souvenirs, food hampers, gift bags or staff appreciation packages, a bottle of palm oil is something people can actually use.' ELSE description END WHERE id = 'palm-oil-500ml' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'palm-oil-500ml', lead = 'For your favourite Nigerian soups, stews and that familiar palm oil taste.', case_pack = NULL, details = '{"uses":["Egusi Soup","Efo Riro","Okra Soup","Beans Porridge","Ofada Stew (Ayamase)","Vegetable Sauce"],"usesTitle":"What Can You Make?","related":["groundnuts-oil-500ml","brown-beans-1kg","ofada-brown-rice-1kg","pepper-relish-450g"]}'::jsonb, description = CASE WHEN description IN ('', 'For your favourite Nigerian soups, stews and that familiar palm oil taste.') THEN 'You shouldn’t have to wonder what’s been added to your palm oil.

With 3Pees Palm Oil, there’s no added colouring. Just that familiar palm oil taste for the soups, stews and everyday meals you love.

From your favourite egusi soup and efo riro to beans porridge and everyday stews, it brings that familiar palm oil flavour to the table.

And if you’re putting together wedding souvenirs, food hampers, gift bags or staff appreciation packages, a bottle of palm oil is something people can actually use.' ELSE description END WHERE id = 'palm-oil-1l' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'popcorn-kernels-300g', lead = 'Movie night, unexpected guests or a little snack break? Just pop and enjoy.', case_pack = NULL, details = '{"directions":["Heat a little cooking oil in a pot with a lid.","Add the popcorn kernels and cover.","Shake the pot gently as the kernels pop.","Once the popping slows, take the pot off the heat.","Add your favourite seasoning and enjoy."],"uses":["Classic Salted Popcorn","Sweet Popcorn","Caramel Popcorn","Spicy Popcorn","Butter Popcorn"],"usesTitle":"What Can You Make?","related":["ripe-plantain-chips-80g","unripe-plantain-chips-200g","sweet-potato-chips-200g"],"preparation":"Pop before eating. Suitable for stovetop preparation or an appropriate popcorn maker."}'::jsonb, description = CASE WHEN description IN ('', 'Movie night, unexpected guests or a little snack break? Just pop and enjoy.') THEN 'Movie picked. Everyone settled. Now, who’s making the popcorn?

With 3Pees Popcorn Kernels, there’s no need to start removing corn from the cob or sorting through kernels. We’ve already taken care of that part.

The kernels come cleaned, sorted and ready to pop, so you can make a fresh bowl of popcorn in minutes.

Whether it’s movie night with the family, friends coming over, a date night at home or something to snack on during your favourite series, you’re only a few pops away.

And because it’s from a Nigerian-owned food brand, you’ve got another local brand to choose for your snack time.

Putting together movie-night gift boxes, birthday gift bags, food hampers or staff appreciation packages? Add a pack for someone who loves a good snack.' ELSE description END WHERE id = 'popcorn-kernels-300g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'ripe-plantain-chips-80g', lead = 'Making snack time a little sweeter, one crunchy bite at a time.', case_pack = NULL, details = '{"uses":["Movie Nights","Road Trips","Work Breaks","Picnics & Hangouts","Parties & Gift Bags"],"usesTitle":"When Can You Enjoy It?","related":["unripe-plantain-chips-200g","sweet-potato-chips-200g","popcorn-kernels-300g"],"preparation":"Ready to eat."}'::jsonb, description = CASE WHEN description IN ('', 'Making snack time a little sweeter, one crunchy bite at a time.') THEN 'There’s something about the sweet taste of ripe plantain that never gets old.

With 3Pees Ripe Plantain Chips, you’re getting the real thing. Real ripe plantains, sliced and fried into crunchy chips you can enjoy straight from the pack.

Whether you’re watching a movie, taking a break at work, travelling or sharing snacks with friends and family, there’s always room for a little plantain goodness.

And if you’re putting together wedding souvenirs, birthday gift bags, food hampers or staff appreciation packages, why not add a snack everyone already knows and loves?' ELSE description END WHERE id = 'ripe-plantain-chips-80g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'ripe-plantain-chips-80g', lead = 'Making snack time a little sweeter, one crunchy bite at a time.', case_pack = NULL, details = '{"uses":["Movie Nights","Road Trips","Work Breaks","Picnics & Hangouts","Parties & Gift Bags"],"usesTitle":"When Can You Enjoy It?","related":["unripe-plantain-chips-200g","sweet-potato-chips-200g","popcorn-kernels-300g"],"preparation":"Ready to eat."}'::jsonb, description = CASE WHEN description IN ('', 'Making snack time a little sweeter, one crunchy bite at a time.') THEN 'There’s something about the sweet taste of ripe plantain that never gets old.

With 3Pees Ripe Plantain Chips, you’re getting the real thing. Real ripe plantains, sliced and fried into crunchy chips you can enjoy straight from the pack.

Whether you’re watching a movie, taking a break at work, travelling or sharing snacks with friends and family, there’s always room for a little plantain goodness.

And if you’re putting together wedding souvenirs, birthday gift bags, food hampers or staff appreciation packages, why not add a snack everyone already knows and loves?' ELSE description END WHERE id = 'ripe-plantain-chips-200g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'unripe-plantain-chips-200g', lead = 'Not a fan of sweet plantain chips? Here’s something crunchy for you.', case_pack = NULL, details = '{"uses":["Movie Nights","Road Trips","Work Breaks","Picnics & Hangouts","Parties & Gift Bags"],"usesTitle":"When Can You Enjoy It?","related":["ripe-plantain-chips-80g","sweet-potato-chips-200g","popcorn-kernels-300g"],"preparation":"Ready to eat."}'::jsonb, description = CASE WHEN description IN ('', 'Not a fan of sweet plantain chips? Here’s something crunchy for you.') THEN 'Some people love their plantain chips sweet. Others just want that good, savoury crunch.

If you’re in the second group, 3Pees Unripe Plantain Chips is for you.

Made from real unripe plantains, sliced and fried into crunchy chips, it’s the kind of snack you can enjoy straight from the pack.

Whether you’re watching your favourite series, taking a break at work, travelling or sharing snacks with friends, there’s always a good time to open a pack.

And if you’re putting together wedding souvenirs, birthday gift bags, food hampers or staff appreciation packages, why not include something people can enjoy?' ELSE description END WHERE id = 'unripe-plantain-chips-200g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'sweet-potato-chips-200g', lead = 'A little sweetness, a good crunch, and something different for snack time.', case_pack = NULL, details = '{"uses":["Movie Nights","Road Trips","Work & School Breaks","Picnics & Hangouts","Parties & Gift Bags"],"usesTitle":"When Can You Enjoy It?","related":["ripe-plantain-chips-80g","unripe-plantain-chips-200g","popcorn-kernels-300g"],"preparation":"Ready to eat."}'::jsonb, description = CASE WHEN description IN ('', 'A little sweetness, a good crunch, and something different for snack time.') THEN 'Who says snack time has to be the same every day?

If you love a good crunchy snack but want something different from your usual plantain chips, 3Pees Sweet Potato Chips is worth a try.

Made from real sweet potatoes, these chips bring that lovely, slightly sweet potato taste to every bite.

Whether you’re watching a movie, taking a break at work, travelling or sharing snacks with friends and family, there’s always a reason to open a pack.

And if you’re putting together wedding souvenirs, birthday gift bags, food hampers or staff appreciation packages, why not add something a little different for everyone to enjoy?' ELSE description END WHERE id = 'sweet-potato-chips-200g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'tigernut-seeds-250g', lead = 'Enjoy them as a snack or make your own refreshing tigernut milk at home.', case_pack = NULL, details = '{"uses":["Homemade Tigernut Milk (Kunu Aya)","Tigernut Milk with Dates","Tigernut & Coconut Drink","Tigernut Smoothies","Tigernuts as a Snack"],"usesTitle":"What Can You Make?","related":["whole-dates-250g","dates-powder-150g","quick-oat-500g"],"preparation":"Wash thoroughly before use. If using dried tigernuts, soak in clean water to soften before chewing or blending."}'::jsonb, description = CASE WHEN description IN ('', 'Enjoy them as a snack or make your own refreshing tigernut milk at home.') THEN 'You can buy tigernuts at the market. But knowing how they’ve been handled before they reach your kitchen matters too.

That’s why we take care with ours. 3Pees Tigernuts are sourced from farms, carefully prepared, dried and packed for you, with no added preservatives.

Just real tigernuts, the way you know and love them.

Enjoy them as a snack or soak and blend them with dates and coconut for a refreshing glass of homemade kunu aya.

And if you’re putting together wedding souvenirs, food hampers, gift bags or staff appreciation packages, they’re a thoughtful addition for anyone who enjoys traditional Nigerian favourites.' ELSE description END WHERE id = 'tigernut-seeds-250g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'whole-dates-250g', lead = 'A little something sweet, straight from the pack.', case_pack = NULL, details = '{"uses":["Homemade Tigernut Milk (Kunu Aya)","Dates & Banana Smoothies","Overnight Oats with Dates","Date Energy Balls","Date-Sweetened Pancakes"],"usesTitle":"What Can You Make?","related":["tigernut-seeds-250g","dates-powder-150g","quick-oat-500g","oat-flour-500g"],"preparation":"Enjoy as a snack or use in recipes. Check for and remove pits before blending or chopping."}'::jsonb, description = CASE WHEN description IN ('', 'A little something sweet, straight from the pack.') THEN 'Dates are naturally sweet. They don’t need anything extra to make them that way.

With 3Pees Whole Dates, it’s about keeping things simple. Carefully sourced from farms, prepared, dried and packed for you, with no added preservatives.

Just the natural sweetness of real dates.

Enjoy them straight from the pack, add a few to your morning oats or blend them with tigernuts to make homemade kunu aya.

And if you’re putting together wedding souvenirs, food hampers, gift bags or staff appreciation packages, they’re a lovely way to share something naturally sweet.' ELSE description END WHERE id = 'whole-dates-250g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'dates-powder-150g', lead = 'The natural sweetness of dates, without the soaking or blending.', case_pack = NULL, details = '{"uses":["Oats with Dates Powder","Pap (Akamu) with Dates Powder","Banana & Oat Pancakes","Date-Sweetened Smoothies","Homemade Muffins","Tigernut Milk with Dates"],"usesTitle":"What Can You Make?","related":["quick-oat-500g","oat-flour-500g","tigernut-seeds-250g","whole-dates-250g"],"preparation":"Add directly to food or use in recipes. No grinding required."}'::jsonb, description = CASE WHEN description IN ('', 'The natural sweetness of dates, without the soaking or blending.') THEN 'Love the natural sweetness of dates but don’t always want to soak, remove the seeds and blend them yourself?

We’ve made that part easier.

With 3Pees Dates Powder, you get the sweetness of real dates in a powdered form that’s easy to add to your favourite meals.

Sprinkle some into your morning oats, stir it into your pap, add it to pancake batter or blend it into your smoothies.

It’s a simple way to enjoy dates without all the preparation. And with a Nigerian-owned food brand behind it, you’ve got another familiar option for your kitchen.

Putting together wedding souvenirs, food hampers, gift bags or staff appreciation packages? It’s also a thoughtful addition for anyone who enjoys cooking, baking or making their own breakfast.' ELSE description END WHERE id = 'dates-powder-150g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'zobo-leaves-150g', lead = 'For that refreshing homemade zobo, just the way you like it.', case_pack = NULL, details = '{"directions":["Rinse your zobo leaves thoroughly with clean water.","Add the leaves to a pot of water.","Bring to a boil and simmer for approximately 10–15 minutes.","Add ginger, cloves or pineapple to your taste.","Strain, sweeten if desired and allow to cool.","Refrigerate promptly and serve chilled."],"uses":["Classic Nigerian Zobo","Pineapple & Ginger Zobo","Spiced Zobo with Cloves","Citrus Zobo","Zobo Mocktails"],"usesTitle":"What Can You Make?","related":["whole-dates-250g","dates-powder-150g","tigernut-seeds-250g"],"preparation":"Rinse thoroughly before brewing. Boil in clean water, strain and flavour as desired."}'::jsonb, description = CASE WHEN description IN ('', 'For that refreshing homemade zobo, just the way you like it.') THEN 'A good glass of zobo starts with good leaves.

And when you’re making it for yourself or your family, you want to know what you’re putting in the pot.

That’s why we take care with ours.

3Pees Zobo Leaves are sourced from farms, carefully dried and neatly packaged, so you can enjoy the real taste of hibiscus in every batch you make.

Whether you love yours with ginger, pineapple, cloves or a little extra sweetness, you get to make it just the way you like it.

Making zobo for a family gathering, party or just to keep chilled in your fridge? You’ve got the leaves ready whenever you need them.

And if you’re putting together wedding souvenirs, food hampers, gift bags or staff appreciation packages, it’s a thoughtful addition for anyone who enjoys homemade Nigerian drinks.' ELSE description END WHERE id = 'zobo-leaves-150g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'zobo-drink-500ml', lead = 'That rich, familiar zobo taste, bottled for you.', case_pack = NULL, details = '{"uses":["Lunch & Dinner","Family Gatherings","Parties & Celebrations","Work Breaks","Picnics & Hangouts","Wedding Souvenirs & Gift Packs"],"usesTitle":"When Can You Enjoy It?","related":["zobo-leaves-150g","popcorn-kernels-300g","ripe-plantain-chips-80g","sweet-potato-chips-200g"],"preparation":"Ready to drink. Best enjoyed chilled."}'::jsonb, description = CASE WHEN description IN ('', 'That rich, familiar zobo taste, bottled for you.') THEN 'Zobo is everywhere. But when you love zobo, you know the taste you’re looking for.

That rich, familiar hibiscus flavour that makes you want another sip.

That’s what 3Pees Zobo Drink is all about. Bringing you the authentic taste of Nigerian zobo, bottled and ready for you to enjoy.

Whether you’re having lunch, sharing a meal with family or hosting friends, there’s always room for a good bottle of zobo.

And if you’re putting together wedding souvenirs, party packs, gift bags or staff appreciation packages, why not share a drink people already know and love?' ELSE description END WHERE id = 'zobo-drink-500ml' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'frozen-meat-pie-150g', lead = 'Keep the meat pies coming, without making them from scratch.', case_pack = 40, details = '{"preparation":"Cook thoroughly according to the instructions on the packaging before serving."}'::jsonb, description = CASE WHEN description IN ('', 'Keep the meat pies coming, without making them from scratch.') THEN 'Your customers love meat pies. But preparing them from scratch every day takes time.

That’s where 3Pees Frozen Meat Pies come in.

Already prepared and stocked frozen, they’re ready for your kitchen whenever you need them. Each pack contains 40 meat pies, weighing 150g each.

Whether you’re running a bakery, restaurant or fast-food outlet, you can spend less time preparing pastries and more time serving your customers.' ELSE description END WHERE id = 'frozen-meat-pie-150g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'frozen-chicken-pie-150g', lead = 'Keep your customers coming back for chicken pies, without the hassle of making them from scratch.', case_pack = 40, details = '{"origin":"Nigeria","preparation":"Cook thoroughly according to the instructions on the packaging before serving."}'::jsonb, description = CASE WHEN description IN ('', 'Keep your customers coming back for chicken pies, without the hassle of making them from scratch.') THEN 'Your customers want chicken pies. You want a kitchen that can keep up with the orders.

But preparing pastry, making the filling and putting everything together takes time.

That’s where 3Pees Frozen Chicken Pies come in.

Already prepared and stocked frozen, they’re available whenever your kitchen needs them. Each pack contains 40 frozen chicken pies, weighing 150g each.

Whether you run a bakery, restaurant or fast-food outlet, you can spend less time preparing pastries and more time getting orders ready for your customers.' ELSE description END WHERE id = 'frozen-chicken-pie-150g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'frozen-fish-pie-150g', lead = 'Keep fish pies on your menu without making them from scratch.', case_pack = 40, details = '{"origin":"Nigeria","preparation":"Cook thoroughly according to the instructions on the packaging before serving."}'::jsonb, description = CASE WHEN description IN ('', 'Keep fish pies on your menu without making them from scratch.') THEN 'Your customers enjoy a good fish pie. But preparing the filling, making the dough and putting everything together takes time.

Why start from scratch when that part is already taken care of?

With 3Pees Frozen Fish Pies, your kitchen has one less thing to prepare. Each pack contains 40 frozen fish pies, weighing 150g each, already prepared and stocked frozen for your business.

Whether you run a bakery, restaurant or fast-food outlet, you can focus on preparing orders and serving your customers.

And with regular supply available, keeping fish pies on your menu becomes one less thing to worry about.' ELSE description END WHERE id = 'frozen-fish-pie-150g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'frozen-beef-samosa-40g', lead = 'Keep the samosas coming, without all the folding and preparation.', case_pack = 100, details = '{"origin":"Nigeria","preparation":"Cook thoroughly according to the instructions on the packaging before serving."}'::jsonb, description = CASE WHEN description IN ('', 'Keep the samosas coming, without all the folding and preparation.') THEN 'Making samosas from scratch takes time. Preparing the filling, folding the pastry and getting everything ready can be a lot of work, especially when you have customers waiting.

Why not leave that part to us?

With 3Pees Frozen Beef Samosas, the preparation is already taken care of. Each pack contains 100 frozen beef samosas, weighing 40g each, prepared and stocked frozen for your business.

Whether you’re running a restaurant, catering for an event or serving customers at a fast-food outlet, you can spend less time preparing samosas and more time getting orders out.' ELSE description END WHERE id = 'frozen-beef-samosa-40g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'frozen-vegetable-spring-roll-50g', lead = 'All the spring rolls your customers love, without the hours of preparation.', case_pack = 100, details = '{"origin":"Nigeria","preparation":"Cook thoroughly according to the instructions on the packaging before serving."}'::jsonb, description = CASE WHEN description IN ('', 'All the spring rolls your customers love, without the hours of preparation.') THEN 'Spring rolls are always a welcome addition to the menu. But preparing the vegetables, wrapping each roll and getting everything ready takes time.

What if your kitchen could skip all that?

With 3Pees Frozen Vegetable Spring Rolls, the preparation is already taken care of.

Each pack contains 100 frozen vegetable spring rolls, weighing 50g each, prepared and stocked frozen for your business.

Whether you’re running a restaurant, catering for events or serving customers at a fast-food outlet, you can spend less time rolling and wrapping, and more time serving.' ELSE description END WHERE id = 'frozen-vegetable-spring-roll-50g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
