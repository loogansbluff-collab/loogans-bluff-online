// Approved West Highway property names in survey ID order. IDs remain numeric internally.
export const westPropertyNames: readonly string[] = [
  "Crow Ladies Hut", // 001
  "Don's Mess", // 002
  "Billy's Kids", // 003
  "Earl's Retreat", // 004
  "The Grumpy Goose", // 005
  "Uncle Buck's", // 006
  "Betty's Bungalow", // 007
  "The Loose Screw", // 008
  "Larry's Lazy Acres", // 009
  "The Empty Nest", // 010
  "Moose Motel", // 011
  "The Rusty Roof", // 012
  "Grandpa's Escape", // 013
  "The Broken Oar", // 014
  "Dorothy's Digs", // 015
  "The Crooked Chimney", // 016
  "The Angry Rooster", // 017
  "Frank's Hideout", // 018
  "The Last Resort", // 019
  "Bob's Backyard", // 020
  "The Tipsy Tractor", // 021
  "Wanda's Wilderness", // 022
  "The Soggy Sock", // 023
  "The Missing Shingle", // 024
  "Fred's Shed", // 025
  "The Lazy Beaver", // 026
  "Hank's Hollow", // 027
  "The Wobbly Porch", // 028
  "The Snoring Bear", // 029
  "Granny's Getaway", // 030
  "Pete's Paradise", // 031
  "The Dusty Boot", // 032
  "The Pickled Pig", // 033
  "Marvin's Mansion", // 034
  "The Bent Nail", // 035
  "The Silly Squirrel", // 036
  "Rusty's Ranch", // 037
  "Brenda's Bunker", // 038
  "The Frozen Hose", // 039
  "The Happy Hermit", // 040
  "The Screaming Chicken", // 041
  "Walter's Woods", // 042
  "The Missing Goat", // 043
  "The Cheap Seats", // 044
  "The Wrong Turn", // 045
  "Cecil's Shack", // 046
  "The Bald Badger", // 047
  "The Empty Wallet", // 048
  "The Cackling Crow", // 049
  "Doug's Dugout", // 050
  "Maggie's Mudhole", // 051
  "The Lopsided Lodge", // 052
  "The Stubborn Mule", // 053
  "Charlie's Chalet", // 054
  "The Broken Fence", // 055
  "Rita's Refuge", // 056
  "The Sleepy Fox", // 057
  "Howard's Hideaway", // 058
  "The Last Donut", // 059
  "The Barking Barn", // 060
  "The Muddy Moose", // 061
  "Debbie's Den", // 062
  "The Leaky Bucket", // 063
  "Gord's Garage", // 064
  "The Confused Coyote", // 065
  "The Old Boot", // 066
  "Mildred's Manor", // 067
  "The Crooked Post", // 068
  "The Wandering Cow", // 069
  "Ralph's Rest", // 070
  "The Cold Coffee", // 071
  "The Grinning Goat", // 072
  "Norman's Nook", // 073
  "The Rotten Stump", // 074
  "The Borrowed Hammer", // 075
  "The Big Nap", // 076
  "The Stinky Skunk", // 077
  "Terry's Territory", // 078
  "The Lost Mitten", // 079
  "The Dust Bowl", // 080
  "The Nervous Elk", // 081
  "Ma's Place", // 082
  "The Forgotten Farm", // 083
  "The Snapped Shovel", // 084
  "The Happy Camper", // 085
  "Winston's Woodshed", // 086
  "The Rusty Tractor", // 087
  "The Noisy Neighbour", // 088
  "The Lonely Loon", // 089
  "Harvey's Haven", // 090
  "The Flat Tire", // 091
  "The Lazy Llama", // 092
  "Bert's Barn", // 093
  "The Crooked Gate", // 094
  "The Broken Kettle", // 095
  "The Stolen Picnic", // 096
  "The Confused Duck", // 097
  "Olive's Orchard", // 098
  "The Spare Bedroom", // 099
  "Century Shack", // 100
  "The Worn Out Welcome", // 101
  "Herbie's Hideout", // 102
  "The Lost Slipper", // 103
  "The Fat Cat", // 104
  "The Mountain Misfit", // 105
  "Gus's Gully", // 106
  "The Squeaky Door", // 107
  "The Suspicious Sheep", // 108
  "Doris's Domain", // 109
  "The Roaming Rabbit", // 110
  "The Triple Trouble", // 111
  "The Rusted Rake", // 112
  "The Miserable Mouse", // 113
  "Edith's Estate", // 114
  "The Old Toolbox", // 115
  "The Laughing Lynx", // 116
  "Mel's Mud Shack", // 117
  "The Forgotten Lunch", // 118
  "The Crooked Ladder", // 119
  "The Wild Turkey", // 120
  "The Broken Thermostat", // 121
  "Archie's Acres", // 122
  "The Three Stooges' Barn", // 123
  "The Windy Widow", // 124
  "The Lost Lumberjack", // 125
  "Mabel's Meadow", // 126
  "The Unpaid Mortgage", // 127
  "The Sneaky Weasel", // 128
  "The Frozen Faucet", // 129
  "Floyd's Farm", // 130
  "The Grumpy Gardener", // 131
  "The Dusty Diner", // 132
  "The Disappearing Donkey", // 133
  "Nelson's Nest", // 134
  "The Bent Broom", // 135
  "The Empty Fridge", // 136
  "The Jumping Jackrabbit", // 137
  "Phyllis's Place", // 138
  "The Rusty Wheelbarrow", // 139
  "The Broken Compass", // 140
  "The Hairy Hare", // 141
  "Trevor's Tavern", // 142
  "The Rotten Apple", // 143
  "The Unfinished Deck", // 144
  "The Bearded Beaver", // 145
  "Harvey's Half Acre", // 146
  "The Lost Lunchbox", // 147
  "The Squealing Piglet", // 148
  "The Silent Chainsaw", // 149
  "Chester's Chestnut", // 150
  "The Happy Hoarder", // 151
  "The Abandoned Barbecue", // 152
  "The Dizzy Deer", // 153
  "Pauline's Patch", // 154
  "The Burnt Toast", // 155
  "The Muddy Mattress", // 156
  "The Useless Umbrella", // 157
  "Arnold's Attic", // 158
  "The Wandering Wolf", // 159
  "The Broken Clock", // 160
  "The Greedy Goose", // 161
  "Stanley's Sanctuary", // 162
  "The Crooked Cabin", // 163
  "The Missing Mailbox", // 164
  "The Sleepwalking Skunk", // 165
  "Roger's Roost", // 166
  "The Empty Gas Can", // 167
  "The Nervous Rabbit", // 168
  "The Sinking Shed", // 169
  "Harold's Hill", // 170
  "The Broken Bench", // 171
  "The Lazy Landlord", // 172
  "The Raven's Revenge", // 173
  "Myrtle's Manor", // 174
  "The Forgotten Password", // 175
  "The Lumpy Lawn", // 176
  "The Bumbling Bear", // 177
  "Alfred's Acres", // 178
  "The Rotten Potato", // 179
  "The Unwanted Guest", // 180
  "The Sneezing Squirrel", // 181
  "Elsie's Escape", // 182
  "The Broken Lawn Mower", // 183
  "The Last Pancake", // 184
  "The Waddling Goose", // 185
  "Morris's Meadow", // 186
  "The Droopy Dog", // 187
  "The Missing Tooth", // 188
  "The Unlucky Horseshoe", // 189
  "Gladys's Getaway", // 190
  "The Rookie Rancher", // 191
  "The Crooked Cupboard", // 192
  "The Forgetful Farmer", // 193
  "Wendell's Wilderness", // 194
  "The Rusty Lantern", // 195
  "The Empty Birdhouse", // 196
  "The Napping Neighbour", // 197
  "Lucille's Landing", // 198
  "The Broken Snowblower", // 199
  "The Double Century", // 200
  "The Impatient Porcupine", // 201
  "Percy's Palace", // 202
  "The Missing Muffler", // 203
  "The Backseat Driver", // 204
  "The Lazy Fisherman", // 205
  "Delbert's Digs", // 206
  "The Crooked Clothesline", // 207
  "The Frozen Peas", // 208
  "The Worn Out Cowboy", // 209
  "The Mountain Doormat", // 210
  "Muriel's Meadow", // 211
  "The Missing Sock", // 212
  "The Angry Alpaca", // 213
  "Wallace's Woods", // 214
  "The Runaway Tractor", // 215
  "The Broken Fishing Rod", // 216
  "The Squawking Raven", // 217
  "Duncan's Ditch", // 218
  "The Unhappy Hen", // 219
  "The Wooden Spoon", // 220
  "The Nervous Neighbour", // 221
  "The Three Ducks", // 222
  "Reggie's Retreat", // 223
  "The Missing Trailer", // 224
  "The Grumpy Grandpa", // 225
  "Gertrude's Garden", // 226
  "The Burnt Bacon", // 227
  "The Rusty Radiator", // 228
  "The Clumsy Cowboy", // 229
  "Leonard's Lodge", // 230
  "The Frozen Puddle", // 231
  "The Lost Chicken", // 232
  "The Old Dustpan", // 233
  "Maud's Meadow", // 234
  "The Broken Wheel", // 235
  "The Spooked Horse", // 236
  "The Exhausted Elk", // 237
  "Bernard's Barnyard", // 238
  "The Missing Keys", // 239
  "The Creaking Floor", // 240
  "The Angry Antler", // 241
  "Raymond's Ranch", // 242
  "The Stale Donut", // 243
  "The Crooked Window", // 244
  "The Lazy Lumberjack", // 245
  "Marlene's Mansion", // 246
  "The Dusty Dashboard", // 247
  "The Snoring Farmer", // 248
  "The Missing Milk", // 249
  "Halfway Hideout", // 250
  "The Rusty Bucket", // 251
  "The Laughing Cow", // 252
  "The Wobbly Wheel", // 253
  "Esther's Estate", // 254
  "The Bent Fork", // 255
  "The Grumpy Groundhog", // 256
  "The Shivering Sheep", // 257
  "Alvin's Acres", // 258
  "The Lost Remote", // 259
  "The Crooked Cowbell", // 260
  "The Empty Cookie Jar", // 261
  "Ruth's Retreat", // 262
  "The Wandering Goose", // 263
  "The Broken Bar Stool", // 264
  "The Lumpy Gravy", // 265
  "Franklin's Farm", // 266
  "The Unwashed Truck", // 267
  "The Missing Axe", // 268
  "The Nervous Cow", // 269
  "Winifred's Woods", // 270
  "The Noisy Chimney", // 271
  "The Frozen Chicken", // 272
  "The Angry Gardener", // 273
  "Hector's Hideaway", // 274
  "The Flat Pancake", // 275
  "The Sleepy Shepherd", // 276
  "The Dusty Saddle", // 277
  "Agnes's Acres", // 278
  "The Broken Spatula", // 279
  "The Missing Horse", // 280
  "The Wobbly Table", // 281
  "Two Old Crows", // 282
  "Douglas's Den", // 283
  "The Rusty Saw", // 284
  "The Forgotten Supper", // 285
  "Florence's Farm", // 286
  "The Grumbling Goat", // 287
  "The Burnt Biscuit", // 288
  "The Missing Fishing Boat", // 289
  "Gerald's Gully", // 290
  "The Happy Horse", // 291
  "The Bent Pitchfork", // 292
  "The Tired Turkey", // 293
  "Nellie's Nest", // 294
  "The Broken Watering Can", // 295
  "The Muddy Shoes", // 296
  "The Last Log", // 297
  "Ronald's Retreat", // 298
  "The Lost Banjo", // 299
  "Three Hundred Headaches", // 300
  "The Rusty Crowbar", // 301
  "Albert's Acres", // 302
  "The Unlucky Duck", // 303
  "The Sleepy Moose", // 304
  "The Missing Sandwich", // 305
  "Lois's Lodge", // 306
  "The Wobbly Windmill", // 307
  "The Crooked Raccoon", // 308
  "The Unpaid Rent", // 309
  "Freda's Farmhouse", // 310
  "The Lazy Goose", // 311
  "The Old Paint Can", // 312
  "The Burnt Firewood", // 313
  "Arthur's Attic", // 314
  "The Broken Mop", // 315
  "The Confused Cowboy", // 316
  "The Lost Cowbell", // 317
  "Ethel's Escape", // 318
  "The Dusty Doghouse", // 319
  "The Frozen Fence", // 320
  "The Backward Farmer", // 321
  "Clyde's Cabin", // 322
  "The Snoring Squirrel", // 323
  "The Forgotten Toolbox", // 324
  "The Muddy Chicken", // 325
  "Violet's Valley", // 326
  "The Rusty Gas Tank", // 327
  "The Crooked Roof", // 328
  "The Hungry Hermit", // 329
  "Milton's Meadow", // 330
  "The Broken Teacup", // 331
  "The Wandering Chicken", // 332
  "Three Mad Farmers", // 333
  "Gordon's Grove", // 334
  "The Empty Feedbag", // 335
  "The Grumpy Granny", // 336
  "The Lost Wheelbarrow", // 337
  "Wilma's Wilderness", // 338
  "The Stubborn Squirrel", // 339
  "The Missing Fence", // 340
  "The Frozen Fingers", // 341
  "Clifford's Cottage", // 342
  "The Broken Radio", // 343
  "The Laughing Loon", // 344
  "The Rusted Horseshoe", // 345
  "Pearl's Paradise", // 346
  "The Floppy Hat", // 347
  "The Unhappy Camper", // 348
  "The Lost Cattleman", // 349
  "The Half-Finished House", // 350
  "Irene's Inn", // 351
  "The Noisy Toilet", // 352
  "The Crooked Lantern", // 353
  "Lyle's Landing", // 354
  "The Wandering Donkey", // 355
  "The Broken Bowl", // 356
  "The Angry Woodpecker", // 357
  "Bessie's Bungalow", // 358
  "The Rusty Wrench", // 359
  "Full Circle Farm", // 360
  "The Lost Deerskin", // 361
  "Kenneth's Kingdom", // 362
  "The Frozen Firewood", // 363
  "The Giggling Goat", // 364
  "The Yearlong Naps", // 365
  "Greta's Grove", // 366
  "The Crooked Tractor", // 367
  "The Empty Woodshed", // 368
  "The Sleepy Shepherdess", // 369
  "Russell's Ranch", // 370
  "The Broken Biscuit", // 371
  "The Stolen Sandwich", // 372
  "The Nervous Woodchuck", // 373
  "Dolly's Digs", // 374
  "The Forgotten Coffee", // 375
  "The Muddy Floorboards", // 376
  "The Grumpy Grizzly", // 377
  "Jerome's Junction", // 378
  "The Bent Wrench", // 379
  "The Unwashed Dishes", // 380
  "The Sneaky Chipmunk", // 381
  "Verna's Valley", // 382
  "The Missing Snow Shovel", // 383
  "The Broken Bird Feeder", // 384
  "The Confused Fox", // 385
  "Lloyd's Lodge", // 386
  "The Spoiled Milk", // 387
  "The Wobbly Fence", // 388
  "The Unlucky Trapper", // 389
  "Henrietta's Haven", // 390
  "The Empty Pantry", // 391
  "The Rusty Gate", // 392
  "The Sleepy Skunk", // 393
  "Otis's Orchard", // 394
  "The Burnt Sausage", // 395
  "The Old Fishing Hole", // 396
  "The Angry Mallard", // 397
  "Bernice's Bungalow", // 398
  "The Missing Horseshoe", // 399
  "Four Hundred Fools", // 400
  "The Wooden Nickel", // 401
  "Arnold's Alley", // 402
  "The Crooked Cow", // 403
  "House Not Found", // 404
  "The Frozen Dinner", // 405
  "Maureen's Meadow", // 406
  "The Muddy Boots", // 407
  "The Broken Paddle", // 408
  "The Nervous Moose", // 409
  "Jeremiah's Junction", // 410
  "The Local Gossip", // 411
  "The Rotten Turnip", // 412
  "The Lazy Trapper", // 413
  "Rosie's Roost", // 414
  "The Rusty Bicycle", // 415
  "The Lost Wallet", // 416
  "The Hungry Hawk", // 417
  "Quentin's Quarters", // 418
  "The Empty Teapot", // 419
  "The Lazy Leaf", // 420
  "The Stumbling Hiker", // 421
  "Beatrice's Bunker", // 422
  "The Broken Flashlight", // 423
  "The Cranky Crow", // 424
  "The Muddy Horse", // 425
  "Neville's Nook", // 426
  "The Frozen Porch", // 427
  "The Forgotten Fire", // 428
  "The Angry Muskrat", // 429
  "Stanley's Shed", // 430
  "The Missing Garbage Can", // 431
  "The Wobbly Chair", // 432
  "The Lost Prospector", // 433
  "Delia's Den", // 434
  "The Rusty Tongs", // 435
  "The Empty Picnic Basket", // 436
  "The Sleepy Woodpecker", // 437
  "Oswald's Outpost", // 438
  "The Burnt Pie", // 439
  "The Poor Plumber", // 440
  "The Nervous Gopher", // 441
  "Gail's Garden", // 442
  "The Crooked Haystack", // 443
  "Four Frustrated Farmers", // 444
  "The Forgotten Hat", // 445
  "Wilfred's Woods", // 446
  "The Broken Tackle Box", // 447
  "The Muddy Cow", // 448
  "The Happy Hippie", // 449
  "The Dented Fender", // 450
  "Cecil's Cottage", // 451
  "The Rusty Padlock", // 452
  "The Missing Cow", // 453
  "Vivian's Valley", // 454
  "The Frozen Mittens", // 455
  "The Wobbly Tractor", // 456
  "The Angry Acre", // 457
  "Elmer's Estate", // 458
  "The Lost Firewood", // 459
  "The Broken Wheelchair Ramp", // 460
  "The Silly Billy Goat", // 461
  "Hilda's Hideaway", // 462
  "The Dusty Piano", // 463
  "The Crooked Mailbox", // 464
  "The Cranky Cowboy", // 465
  "Reginald's Ranch", // 466
  "The Forgotten Breakfast", // 467
  "The Empty Cup", // 468
  "The Nervous Hunter", // 469
  "Jasper's Junction", // 470
  "The Rusted Snowplow", // 471
  "The Missing Glove", // 472
  "The Grinning Grizzly", // 473
  "Lou's Lost Acres", // 474
  "The Broken Axe Handle", // 475
  "The Sleepy Stallion", // 476
  "The Frozen Garden", // 477
  "Marjorie's Mansion", // 478
  "The Unfinished Fence", // 479
  "The Crooked Shed", // 480
  "The Lost Wheel", // 481
  "Ebenezer's Escape", // 482
  "The Angry Fish", // 483
  "The Broken Fishing Net", // 484
  "The Lazy Mechanic", // 485
  "Sadie's Sanctuary", // 486
  "The Muddy Jacket", // 487
  "The Forgotten Cabin", // 488
  "The Empty Barn", // 489
  "Nigel's Nest", // 490
  "The Rusty Spade", // 491
  "The Wandering Hiker", // 492
  "The Grumpy Gobbler", // 493
  "Ida's Inn", // 494
  "The Broken Birdbath", // 495
  "The Missing Dishes", // 496
  "The Frozen Hammer", // 497
  "Wallace's Workshop", // 498
  "The Last Nickel", // 499
  "Five Hundred Bucks", // 500
  "The Lazy Handyman", // 501
  "Letty's Landing", // 502
  "The Angry Chipmunk", // 503
  "The Missing Lumber", // 504
  "The Wobbly Rocking Chair", // 505
  "Douglas's Digs", // 506
  "The Rusty Canteen", // 507
  "The Nervous Bull", // 508
  "The Forgotten Tractor", // 509
  "Orville's Orchard", // 510
  "The Broken Water Pump", // 511
  "The Grumpy Robin", // 512
  "The Empty Suitcase", // 513
  "Marjorie's Meadow", // 514
  "The Muddy Blanket", // 515
  "The Crooked Trail", // 516
  "The Lost Loon", // 517
  "Elvira's Estate", // 518
  "The Rusty Mailbox", // 519
  "The Sleepy Fisherman", // 520
  "The Missing Loaf", // 521
  "Herman's Hideout", // 522
  "The Angry Woodchuck", // 523
  "The Broken Broom", // 524
  "The Wobbly Workbench", // 525
  "Audrey's Acres", // 526
  "The Frozen Watering Hole", // 527
  "The Grinning Fisherman", // 528
  "The Lost Chainsaw", // 529
  "Donald's Domain", // 530
  "The Empty Salt Shaker", // 531
  "The Wandering Rancher", // 532
  "The Rusty Fishing Hook", // 533
  "Maude's Mansion", // 534
  "The Broken Hinge", // 535
  "The Nervous Loon", // 536
  "The Forgotten Garden", // 537
  "Virgil's Valley", // 538
  "The Muddy Wagon", // 539
  "The Last Cup of Coffee", // 540
  "The Angry Mole", // 541
  "Walter's Workshop", // 542
  "The Missing Tractor Seat", // 543
  "The Crooked Water Tower", // 544
  "The Lazy Gardener", // 545
  "Nora's Nest", // 546
  "The Broken Water Bucket", // 547
  "The Frozen Pickle", // 548
  "The Confused Rooster", // 549
  "The Penny Pincher", // 550
  "Ernest's Estate", // 551
  "The Rusty Refrigerator", // 552
  "The Lost Tent", // 553
  "Myrtle's Meadow", // 554
  "Five Frantic Foxes", // 555
  "The Wobbly Cabin", // 556
  "The Empty Kennel", // 557
  "Vernon's Valley", // 558
  "The Burnt Marshmallow", // 559
  "The Grumpy Hunter", // 560
  "The Forgotten Boots", // 561
  "Lambert's Lodge", // 562
  "The Angry Badger", // 563
  "The Crooked Sawhorse", // 564
  "The Lost Garden Gnome", // 565
  "Harriet's Hideaway", // 566
  "The Rusty Snowmobile", // 567
  "The Wandering Woodpecker", // 568
  "The Frozen Doorknob", // 569
  "Franklin's Forest", // 570
  "The Missing Muffin", // 571
  "The Broken Wagon", // 572
  "The Sleepy Rancher", // 573
  "Belinda's Barn", // 574
  "The Muddy Hat", // 575
  "The Cranky Loon", // 576
  "The Unfinished Basement", // 577
  "Ernest's Escape", // 578
  "The Rusty Trailer", // 579
  "The Broken Compass Rose", // 580
  "The Lonely Lumberjack", // 581
  "Rupert's Retreat", // 582
  "The Missing Bell", // 583
  "The Crooked Log", // 584
  "The Grumpy Grandma", // 585
  "Walter's Last Stand", // 586
  "The Forgotten Watering Can", // 587
  "The Frozen Feather", // 588
  "The Wandering Peacock", // 589
  "Shirley's Shack", // 590
  "The Rusty Railing", // 591
  "The Empty Barrel", // 592
  "The Sleepy Goose", // 593
  "Jimmy's Junction", // 594
  "The Broken Hammock", // 595
  "The Muddy Riverbank", // 596
  "The Lost Gold Miner", // 597
  "Soren's Sanctuary", // 598
  "The Last Straw", // 599
  "Six Hundred Squirrels", // 600
  "The Rusty Prospector", // 601
  "Two Bucks Short", // 602
  "The Empty Mine", // 603
  "The Crooked Gold Pan", // 604
  "The Forgotten Fortune", // 605
  "No Refund Ranch", // 606
  "The Broke Millionaire", // 607
  "The Retirement Mistake", // 608
  "The Last Paycheque", // 609
  "The Middle of Nowhere", // 610
  "The Edge of Civilization", // 611
  "We Ran Out of Money", // 612
  "Keep Going Acres", // 613
  "The Forgotten Frontier", // 614
  "The Lost Horizon", // 615
  "The Road Less Maintained", // 616
  "The Missing Neighbours", // 617
  "The Lonely Mountain", // 618
  "The Last Fence Post", // 619
  "The Bottomless Wallet", // 620
  "The Unfinished Dream", // 621
  "The Highway Hermit", // 622
  "The Far Out Farm", // 623
  "The No Signal Shack", // 624
  "The Forgotten Road", // 625
  "The End of the Map", // 626
  "The Distant Donut", // 627
  "The Last Gas Tank", // 628
  "Almost There Acres", // 629
  "Nowhere Near Town", // 630
  "The Final Frontier", // 631
  "Turn Around Buddy", // 632
];
