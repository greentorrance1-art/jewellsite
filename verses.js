/* =========================================================
   Jewel's Life OS — verses.js
   Daily scripture by topic.
   Text is shown in the World English Bible (public domain), fetched once
   per verse from bible-api.com and cached. The KJV text below (also public
   domain) is the offline fallback.
   ========================================================= */

const VERSE_CATS = [
  { id: 'discipline', name: 'Discipline', emoji: '⏳' },
  { id: 'faith', name: 'Faith', emoji: '🕊' },
  { id: 'family', name: 'Family', emoji: '🏡' },
  { id: 'overcoming', name: 'Overcoming obstacles', emoji: '⛰' },
  { id: 'strength', name: 'Strength', emoji: '💪' },
  { id: 'peace', name: 'Peace & worry', emoji: '🌿' },
  { id: 'purpose', name: 'Purpose', emoji: '🌟' },
  { id: 'gratitude', name: 'Gratitude', emoji: '🙏' },
  { id: 'love', name: 'Love', emoji: '💗' }
];

const VERSES = [
  // Discipline
  { c: 'discipline', r: 'Hebrews 12:11', t: 'Now no chastening for the present seemeth to be joyous, but grievous: nevertheless afterward it yieldeth the peaceable fruit of righteousness unto them which are exercised thereby.' },
  { c: 'discipline', r: '1 Corinthians 9:27', t: 'But I keep under my body, and bring it into subjection: lest that by any means, when I have preached to others, I myself should be a castaway.' },
  { c: 'discipline', r: '2 Timothy 1:7', t: 'For God hath not given us the spirit of fear; but of power, and of love, and of a sound mind.' },
  { c: 'discipline', r: 'Proverbs 25:28', t: 'He that hath no rule over his own spirit is like a city that is broken down, and without walls.' },
  { c: 'discipline', r: 'Galatians 6:9', t: 'And let us not be weary in well doing: for in due season we shall reap, if we faint not.' },
  { c: 'discipline', r: 'Colossians 3:23', t: 'And whatsoever ye do, do it heartily, as to the Lord, and not unto men;' },
  // Faith
  { c: 'faith', r: 'Hebrews 11:1', t: 'Now faith is the substance of things hoped for, the evidence of things not seen.' },
  { c: 'faith', r: 'Proverbs 3:5-6', t: 'Trust in the LORD with all thine heart; and lean not unto thine own understanding. In all thy ways acknowledge him, and he shall direct thy paths.' },
  { c: 'faith', r: 'Mark 11:24', t: 'Therefore I say unto you, What things soever ye desire, when ye pray, believe that ye receive them, and ye shall have them.' },
  { c: 'faith', r: '2 Corinthians 5:7', t: 'For we walk by faith, not by sight.' },
  { c: 'faith', r: 'Romans 10:17', t: 'So then faith cometh by hearing, and hearing by the word of God.' },
  { c: 'faith', r: 'Hebrews 11:6', t: 'But without faith it is impossible to please him: for he that cometh to God must believe that he is, and that he is a rewarder of them that diligently seek him.' },
  // Family
  { c: 'family', r: 'Ephesians 4:32', t: 'And be ye kind one to another, tenderhearted, forgiving one another, even as God for Christ\'s sake hath forgiven you.' },
  { c: 'family', r: 'Colossians 3:14', t: 'And above all these things put on charity, which is the bond of perfectness.' },
  { c: 'family', r: 'Psalm 127:3', t: 'Lo, children are an heritage of the LORD: and the fruit of the womb is his reward.' },
  { c: 'family', r: 'Proverbs 22:6', t: 'Train up a child in the way he should go: and when he is old, he will not depart from it.' },
  { c: 'family', r: '1 Peter 4:8', t: 'And above all things have fervent charity among yourselves: for charity shall cover the multitude of sins.' },
  { c: 'family', r: 'Proverbs 31:25', t: 'Strength and honour are her clothing; and she shall rejoice in time to come.' },
  { c: 'family', r: 'Ecclesiastes 4:12', t: 'And if one prevail against him, two shall withstand him; and a threefold cord is not quickly broken.' },
  // Overcoming obstacles
  { c: 'overcoming', r: 'Romans 8:28', t: 'And we know that all things work together for good to them that love God, to them who are the called according to his purpose.' },
  { c: 'overcoming', r: 'Isaiah 41:10', t: 'Fear thou not; for I am with thee: be not dismayed; for I am thy God: I will strengthen thee; yea, I will help thee; yea, I will uphold thee with the right hand of my righteousness.' },
  { c: 'overcoming', r: 'John 16:33', t: 'These things I have spoken unto you, that in me ye might have peace. In the world ye shall have tribulation: but be of good cheer; I have overcome the world.' },
  { c: 'overcoming', r: 'Romans 8:37', t: 'Nay, in all these things we are more than conquerors through him that loved us.' },
  { c: 'overcoming', r: 'James 1:12', t: 'Blessed is the man that endureth temptation: for when he is tried, he shall receive the crown of life, which the Lord hath promised to them that love him.' },
  { c: 'overcoming', r: '2 Corinthians 4:8-9', t: 'We are troubled on every side, yet not distressed; we are perplexed, but not in despair; persecuted, but not forsaken; cast down, but not destroyed;' },
  // Strength
  { c: 'strength', r: 'Philippians 4:13', t: 'I can do all things through Christ which strengtheneth me.' },
  { c: 'strength', r: 'Isaiah 40:31', t: 'But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.' },
  { c: 'strength', r: 'Joshua 1:9', t: 'Have not I commanded thee? Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest.' },
  { c: 'strength', r: 'Psalm 46:1', t: 'God is our refuge and strength, a very present help in trouble.' },
  { c: 'strength', r: '2 Corinthians 12:9', t: 'And he said unto me, My grace is sufficient for thee: for my strength is made perfect in weakness. Most gladly therefore will I rather glory in my infirmities, that the power of Christ may rest upon me.' },
  { c: 'strength', r: 'Psalm 28:7', t: 'The LORD is my strength and my shield; my heart trusted in him, and I am helped: therefore my heart greatly rejoiceth; and with my song will I praise him.' },
  // Peace & worry
  { c: 'peace', r: 'Philippians 4:6-7', t: 'Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God. And the peace of God, which passeth all understanding, shall keep your hearts and minds through Christ Jesus.' },
  { c: 'peace', r: 'John 14:27', t: 'Peace I leave with you, my peace I give unto you: not as the world giveth, give I unto you. Let not your heart be troubled, neither let it be afraid.' },
  { c: 'peace', r: 'Matthew 11:28', t: 'Come unto me, all ye that labour and are heavy laden, and I will give you rest.' },
  { c: 'peace', r: '1 Peter 5:7', t: 'Casting all your care upon him; for he careth for you.' },
  { c: 'peace', r: 'Isaiah 26:3', t: 'Thou wilt keep him in perfect peace, whose mind is stayed on thee: because he trusteth in thee.' },
  { c: 'peace', r: 'Psalm 23:1', t: 'The LORD is my shepherd; I shall not want.' },
  // Purpose
  { c: 'purpose', r: 'Jeremiah 29:11', t: 'For I know the thoughts that I think toward you, saith the LORD, thoughts of peace, and not of evil, to give you an expected end.' },
  { c: 'purpose', r: 'Ephesians 2:10', t: 'For we are his workmanship, created in Christ Jesus unto good works, which God hath before ordained that we should walk in them.' },
  { c: 'purpose', r: 'Proverbs 16:3', t: 'Commit thy works unto the LORD, and thy thoughts shall be established.' },
  { c: 'purpose', r: 'Psalm 139:14', t: 'I will praise thee; for I am fearfully and wonderfully made: marvellous are thy works; and that my soul knoweth right well.' },
  { c: 'purpose', r: 'Philippians 1:6', t: 'Being confident of this very thing, that he which hath begun a good work in you will perform it until the day of Jesus Christ:' },
  { c: 'purpose', r: 'Matthew 5:16', t: 'Let your light so shine before men, that they may see your good works, and glorify your Father which is in heaven.' },
  // Gratitude
  { c: 'gratitude', r: '1 Thessalonians 5:18', t: 'In every thing give thanks: for this is the will of God in Christ Jesus concerning you.' },
  { c: 'gratitude', r: 'Psalm 118:24', t: 'This is the day which the LORD hath made; we will rejoice and be glad in it.' },
  { c: 'gratitude', r: 'Lamentations 3:22-23', t: 'It is of the LORD\'s mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness.' },
  { c: 'gratitude', r: 'Psalm 107:1', t: 'O give thanks unto the LORD, for he is good: for his mercy endureth for ever.' },
  { c: 'gratitude', r: 'James 1:17', t: 'Every good gift and every perfect gift is from above, and cometh down from the Father of lights, with whom is no variableness, neither shadow of turning.' },
  { c: 'gratitude', r: 'Colossians 3:15', t: 'And let the peace of God rule in your hearts, to the which also ye are called in one body; and be ye thankful.' },
  // Love
  { c: 'love', r: '1 Corinthians 13:4', t: 'Charity suffereth long, and is kind; charity envieth not; charity vaunteth not itself, is not puffed up,' },
  { c: 'love', r: '1 John 4:19', t: 'We love him, because he first loved us.' },
  { c: 'love', r: 'John 3:16', t: 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.' },
  { c: 'love', r: 'Zephaniah 3:17', t: 'The LORD thy God in the midst of thee is mighty; he will save, he will rejoice over thee with joy; he will rest in his love, he will joy over thee with singing.' },
  { c: 'love', r: '1 Corinthians 16:14', t: 'Let all your things be done with charity.' },
  { c: 'love', r: '1 John 4:18', t: 'There is no fear in love; but perfect love casteth out fear: because fear hath torment. He that feareth is not made perfect in love.' }
];
