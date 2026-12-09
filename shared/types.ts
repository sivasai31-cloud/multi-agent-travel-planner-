export type TravelStyle =
  | 'Balanced'
  | 'Budget'
  | 'Luxury'
  | 'Adventure'
  | 'Cultural'
  | 'Relaxed';

export type AccommodationType =
  | 'Hotel'
  | 'Resort'
  | 'Hostel'
  | 'Boutique'
  | 'Apartment';

export interface TripRequest {
  startingLocation: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  travelers: number;
  totalBudget: number;
  travelStyle: TravelStyle;
  accommodationType: AccommodationType;
  preferredActivities: string[];
}

export type AgentId =
  | 'coordinator'
  | 'destination'
  | 'budget'
  | 'hotel'
  | 'itinerary';

export type AgentStatus =
  | 'idle'
  | 'queued'
  | 'running'
  | 'revising'
  | 'completed'
  | 'error';

export interface AgentStateSnapshot {
  id: AgentId;
  name: string;
  responsibility: string;
  status: AgentStatus;
  progress: number;
  findings: string[];
  startedAt?: string;
  completedAt?: string;
  revisionCount: number;
}

export interface AgentMessage {
  id: string;
  timestamp: string;
  from: AgentId | 'user';
  to: AgentId | 'all';
  phase: string;
  summary: string;
}

export interface AttractionItem {
  name: string;
  category: string;
  description: string;
  estimatedCost: number;
  lat: number;
  lng: number;
  reason: string;
  source: 'live_places' | 'ai_curated';
}

export interface RecommendedActivity {
  name: string;
  type: 'adventure' | 'cultural' | 'historical' | 'recreational';
  durationHours: number;
  estimatedCost: number;
}

export interface WeatherSummary {
  summary: string;
  avgTempC: number | null;
  precipitationNote: string;
  source: 'open_meteo_live' | 'seasonal_estimate';
}

export interface DestinationReport {
  destinationName: string;
  country: string;
  coordinates: { lat: number; lng: number };
  attractions: AttractionItem[];
  recommendedActivities: RecommendedActivity[];
  bestVisitingSeason: string;
  weatherSummary: WeatherSummary;
  estimatedLocalTravelExpenses: number;
  reasons: string[];
}

export interface HotelOption {
  id: string;
  name: string;
  type: string;
  location: string;
  pricePerNight: number;
  totalStayCost: number;
  rating: number | null;
  ratingVerified: boolean;
  amenities: string[];
  distanceFromAttractionsKm: number;
  bookingLink: string | null;
  lat: number;
  lng: number;
  source: 'amadeus_live' | 'osm_overpass' | 'ai_estimated';
  selected: boolean;
}

export interface BudgetBreakdown {
  totalUserBudget: number;
  totalEstimatedCost: number;
  transportationBudget: number;
  accommodationBudget: number;
  foodBudget: number;
  activityBudget: number;
  miscellaneousExpenses: number;
  emergencyReserve: number;
  remainingBudget: number;
  withinBudget: boolean;
  costSavingAlternatives: string[];
  reconciliationNotes: string[];
}

export interface ItineraryActivity {
  id: string;
  timeSlot: 'Morning' | 'Afternoon' | 'Evening';
  title: string;
  location: string;
  durationHours: number;
  estimatedCost: number;
  notes: string;
  lat?: number;
  lng?: number;
}

export interface FoodRecommendation {
  meal: 'Breakfast' | 'Lunch' | 'Dinner';
  venue: string;
  cuisine: string;
  estimatedCost: number;
}

export interface DaySchedule {
  dayNumber: number;
  date: string;
  theme: string;
  morningActivities: ItineraryActivity[];
  afternoonActivities: ItineraryActivity[];
  eveningActivities: ItineraryActivity[];
  foodRecommendations: FoodRecommendation[];
  travelDuration: string;
  estimatedDailyExpenses: number;
}

export interface CoordinatorEvaluation {
  budgetFeasible: boolean;
  destinationSuitable: boolean;
  accommodationSuitable: boolean;
  itineraryFeasible: boolean;
  revisionsTriggered: number;
  summary: string;
  recommendations: string[];
  conflictsResolved: string[];
}

export interface TravelPlan {
  id: string;
  createdAt: string;
  updatedAt: string;
  isExampleSeed?: boolean;
  request: TripRequest;
  destinationReport: DestinationReport;
  hotels: HotelOption[];
  budget: BudgetBreakdown;
  itinerary: DaySchedule[];
  coordinator: CoordinatorEvaluation;
  agentHistory: AgentMessage[];
  agentStates: Record<AgentId, AgentStateSnapshot>;
}

export interface WorkflowStreamEvent {
  type: 'agent_state' | 'agent_message' | 'phase' | 'complete' | 'error';
  phase?: string;
  agentState?: AgentStateSnapshot;
  message?: AgentMessage;
  plan?: TravelPlan;
  error?: string;
}
