// Towns whose time zone the tz table's main cities don't settle: places near
// a zone line (north Florida, the Tennessee valley, the Idaho panhandle,
// southern Utah, west Texas), and well-known race venues (IRONMAN and 70.3
// towns, the Canaries). Each with its zone. The race setup's guess looks at
// these beside the tz table's cities (zone.ts). Coordinates in degrees, to
// a hundredth, from public gazetteers.
export const ZONE_ANCHORS: readonly (readonly [lat: number, lon: number, tz: string])[] = [
  // the US south-east: Central west of the Apalachicola, Eastern from Tallahassee
  [30.42, -87.22, 'America/Chicago'], // Pensacola
  [30.16, -85.66, 'America/Chicago'], // Panama City
  [30.69, -88.04, 'America/Chicago'], // Mobile
  [29.95, -90.07, 'America/Chicago'], // New Orleans
  [33.52, -86.8, 'America/Chicago'], // Birmingham
  [36.16, -86.78, 'America/Chicago'], // Nashville
  [35.15, -90.05, 'America/Chicago'], // Memphis
  [34.73, -86.59, 'America/Chicago'], // Huntsville, Alabama
  [35.95, -85.03, 'America/Chicago'], // Crossville, Tennessee
  [37.97, -87.57, 'America/Chicago'], // Evansville, Indiana
  [29.73, -84.98, 'America/New_York'], // Apalachicola
  [30.44, -84.28, 'America/New_York'], // Tallahassee
  [30.33, -81.66, 'America/New_York'], // Jacksonville
  [27.95, -82.46, 'America/New_York'], // Tampa
  [25.76, -80.19, 'America/New_York'], // Miami
  [33.75, -84.39, 'America/New_York'], // Atlanta
  [35.05, -85.31, 'America/New_York'], // Chattanooga
  [35.96, -83.92, 'America/New_York'], // Knoxville
  [38.25, -85.76, 'America/New_York'], // Louisville
  [39.77, -86.16, 'America/New_York'], // Indianapolis
  [35.23, -80.84, 'America/New_York'], // Charlotte
  [35.78, -78.64, 'America/New_York'], // Raleigh
  [37.54, -77.44, 'America/New_York'], // Richmond
  [38.9, -77.04, 'America/New_York'], // Washington
  [40.44, -80.0, 'America/New_York'], // Pittsburgh
  [39.96, -83.0, 'America/New_York'], // Columbus
  [41.5, -81.69, 'America/New_York'], // Cleveland
  [42.89, -78.88, 'America/New_York'], // Buffalo
  [44.28, -73.98, 'America/New_York'], // Lake Placid
  [42.36, -71.06, 'America/New_York'], // Boston
  // the middle: Central to the Plains, Mountain from the Rockies' foot
  [38.63, -90.2, 'America/Chicago'], // St Louis
  [39.1, -94.58, 'America/Chicago'], // Kansas City
  [41.26, -95.94, 'America/Chicago'], // Omaha
  [44.98, -93.27, 'America/Chicago'], // Minneapolis
  [43.07, -89.4, 'America/Chicago'], // Madison
  [43.04, -87.91, 'America/Chicago'], // Milwaukee
  [29.76, -95.37, 'America/Chicago'], // Houston
  [32.78, -96.8, 'America/Chicago'], // Dallas
  [30.27, -97.74, 'America/Chicago'], // Austin
  [29.42, -98.49, 'America/Chicago'], // San Antonio
  [31.55, -97.15, 'America/Chicago'], // Waco
  [35.47, -97.52, 'America/Chicago'], // Oklahoma City
  [37.69, -97.34, 'America/Chicago'], // Wichita
  [35.22, -101.83, 'America/Chicago'], // Amarillo
  [33.58, -101.86, 'America/Chicago'], // Lubbock
  [43.55, -96.73, 'America/Chicago'], // Sioux Falls
  [46.81, -100.78, 'America/Chicago'], // Bismarck
  [46.88, -96.79, 'America/Chicago'], // Fargo
  [41.12, -100.77, 'America/Chicago'], // North Platte, Nebraska
  [40.81, -96.7, 'America/Chicago'], // Lincoln, Nebraska
  [41.13, -103.32, 'America/Denver'], // Sidney, Nebraska
  [37.97, -100.87, 'America/Chicago'], // Garden City, Kansas
  [39.35, -101.71, 'America/Denver'], // Goodland, Kansas
  [31.76, -106.49, 'America/Denver'], // El Paso
  [35.08, -106.65, 'America/Denver'], // Albuquerque
  [35.69, -105.94, 'America/Denver'], // Santa Fe
  [38.83, -104.82, 'America/Denver'], // Colorado Springs
  [40.0, -105.27, 'America/Denver'], // Boulder
  [41.14, -104.82, 'America/Denver'], // Cheyenne
  [44.08, -103.23, 'America/Denver'], // Rapid City
  [45.78, -108.5, 'America/Denver'], // Billings
  [46.87, -113.99, 'America/Denver'], // Missoula
  [40.76, -111.89, 'America/Denver'], // Salt Lake City
  [37.1, -113.58, 'America/Denver'], // St George, Utah
  // Arizona keeps standard time all year
  [33.43, -111.94, 'America/Phoenix'], // Tempe
  [32.22, -110.97, 'America/Phoenix'], // Tucson
  [35.2, -111.65, 'America/Phoenix'], // Flagstaff
  [35.19, -114.05, 'America/Phoenix'], // Kingman
  [36.91, -111.46, 'America/Phoenix'], // Page (off the Navajo Nation: Arizona's time)
  [36.13, -111.24, 'America/Denver'], // Tuba City (the Navajo Nation keeps daylight time)
  [34.48, -114.32, 'America/Phoenix'], // Lake Havasu City
  // the west: Pacific, with the Idaho panhandle on it
  [36.17, -115.14, 'America/Los_Angeles'], // Las Vegas
  [36.81, -114.07, 'America/Los_Angeles'], // Mesquite, Nevada
  [47.68, -116.78, 'America/Los_Angeles'], // Coeur d'Alene
  [47.66, -117.43, 'America/Los_Angeles'], // Spokane
  [44.06, -121.31, 'America/Los_Angeles'], // Bend
  [45.52, -122.68, 'America/Los_Angeles'], // Portland
  [38.58, -121.49, 'America/Los_Angeles'], // Sacramento
  [36.97, -122.03, 'America/Los_Angeles'], // Santa Cruz
  [33.2, -117.38, 'America/Los_Angeles'], // Oceanside
  // Canada and Mexico
  [46.21, -74.58, 'America/Toronto'], // Mont-Tremblant
  [45.42, -75.7, 'America/Toronto'], // Ottawa
  [45.03, -79.3, 'America/Toronto'], // Muskoka
  [51.05, -114.07, 'America/Edmonton'], // Calgary
  [49.49, -119.59, 'America/Vancouver'], // Penticton
  [50.12, -122.95, 'America/Vancouver'], // Whistler
  [20.42, -86.92, 'America/Cancun'], // Cozumel
  [22.89, -109.91, 'America/Mazatlan'], // Los Cabos
  // Australia and New Zealand
  [-16.92, 145.77, 'Australia/Brisbane'], // Cairns
  [-28.0, 153.43, 'Australia/Brisbane'], // Gold Coast
  [-28.17, 153.54, 'Australia/Sydney'], // Tweed Heads
  [-31.43, 152.91, 'Australia/Sydney'], // Port Macquarie
  [-35.28, 149.13, 'Australia/Sydney'], // Canberra
  [-38.15, 144.36, 'Australia/Melbourne'], // Geelong
  [-33.65, 115.35, 'Australia/Perth'], // Busselton
  [-38.69, 176.07, 'Pacific/Auckland'], // Taupō
  [-43.53, 172.64, 'Pacific/Auckland'], // Christchurch
  // the Atlantic islands
  [28.92, -13.67, 'Atlantic/Canary'], // Lanzarote
  [28.29, -16.63, 'Atlantic/Canary'], // Tenerife
  [32.65, -16.91, 'Atlantic/Madeira'], // Funchal
  [37.74, -25.67, 'Atlantic/Azores'], // Ponta Delgada
  [39.57, 2.65, 'Europe/Madrid'], // Mallorca
]
