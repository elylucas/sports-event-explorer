import {
  getDropdownOptions,
  getDropdownPanel,
  getDropdownSearchInput,
  getDropdownTrigger,
  getEmptyState,
  getEventCards,
  getEventList,
  getNextButton,
  getPageTitle,
  getPaginatorNav,
  getPrevButton,
  getSearchInput,
  getToggleButton,
} from '../support/app.po';

// ── Fixtures ──────────────────────────────────────────────────────────────

const SPORTS = ['Basketball', 'Football', 'Soccer', 'Wrestling'];

const LIVE_EVENT = {
  id: '1',
  title: 'NBA Finals Game 7',
  sport: 'Basketball',
  league: 'NBA',
  status: 'live',
  startTime: '2026-03-01T19:00:00.000Z',
  liveStats: {
    viewerCount: 4171,
    peakViewerCount: 5000,
    streamHealth: 'excellent',
    lastUpdated: '2026-03-01T19:30:00.000Z',
  },
};

const UPCOMING_EVENT = {
  id: '2',
  title: 'Super Bowl LX',
  sport: 'Football',
  league: 'NFL',
  status: 'upcoming',
  startTime: '2026-03-02T18:00:00.000Z',
};

const COMPLETED_EVENT = {
  id: '3',
  title: 'World Cup Final',
  sport: 'Soccer',
  league: 'FIFA',
  status: 'completed',
  startTime: '2026-02-28T15:00:00.000Z',
};

function eventsResponse(
  data = [LIVE_EVENT, UPCOMING_EVENT, COMPLETED_EVENT],
  metaOverrides: Record<string, number> = {}
) {
  return {
    data,
    meta: {
      total: data.length,
      page: 1,
      pageSize: 20,
      totalPages: 1,
      ...metaOverrides,
    },
  };
}

function setupPage(eventsBody = eventsResponse()) {
  cy.intercept('GET', '/api/sports', { body: { sports: SPORTS } }).as('getSports');
  cy.intercept('GET', '/api/events*', { body: eventsBody }).as('getEvents');
  cy.visit('/');
  cy.wait('@getEvents');
}

// ── Tests ─────────────────────────────────────────────────────────────────

describe('Events Page', () => {
  describe('Smoke test', () => {
    beforeEach(() => setupPage());

    it('displays the page title', () => {
      getPageTitle().should('contain', 'Event Explorer');
    });

    it('renders the filter bar', () => {
      cy.get('app-filter-bar').should('be.visible');
    });

    it('renders the event list with cards', () => {
      getEventList().should('be.visible');
      getEventCards().should('have.length', 3);
    });

    it('shows live stats on live events', () => {
      getEventCards()
        .first()
        .within(() => {
          cy.get('.viewer-count').should('contain', '4,171 viewers');
          cy.get('.health-dot--excellent').should('exist');
        });
    });

    it('does not show live stats on non-live events', () => {
      getEventCards()
        .eq(1)
        .within(() => {
          cy.get('.live-stats').should('not.exist');
        });
    });
  });

  describe('Toggle filter', () => {
    beforeEach(() => setupPage());

    it('sends status=live when Live only toggle is clicked', () => {
      cy.intercept('GET', '/api/events*', { body: eventsResponse([LIVE_EVENT]) }).as(
        'liveRequest'
      );
      getToggleButton().click();
      cy.wait('@liveRequest').its('request.url').should('include', 'status=live');
    });

    it('removes status param when toggled back off', () => {
      cy.intercept('GET', '/api/events*', { body: eventsResponse([LIVE_EVENT]) }).as(
        'liveOn'
      );
      getToggleButton().click();
      cy.wait('@liveOn');

      cy.intercept('GET', '/api/events*', { body: eventsResponse() }).as('liveOff');
      getToggleButton().click();
      cy.wait('@liveOff').its('request.url').should('not.include', 'status=');
    });
  });

  describe('Search filter (debounce)', () => {
    beforeEach(() => setupPage());

    it('does not fire a request immediately after typing', () => {
      cy.clock();
      cy.intercept('GET', '/api/events*').as('searchRequest');
      getSearchInput().type('NBA', { delay: 0 });
      cy.get('@searchRequest.all').should('have.length', 0);
    });

    it('fires a request with title param after 300ms', () => {
      cy.clock();
      cy.intercept('GET', '/api/events*', { body: eventsResponse([LIVE_EVENT]) }).as(
        'searchRequest'
      );
      getSearchInput().type('NBA', { delay: 0 });
      cy.tick(300);
      cy.wait('@searchRequest').its('request.url').should('include', 'title=NBA');
    });

    it('collapses rapid keystrokes into a single request', () => {
      cy.clock();
      cy.intercept('GET', '/api/events*').as('searchRequest');
      getSearchInput().type('N', { delay: 0 });
      getSearchInput().type('B', { delay: 0 });
      getSearchInput().type('A', { delay: 0 });
      cy.get('@searchRequest.all').should('have.length', 0);
      cy.tick(300);
      cy.wait('@searchRequest').its('request.url').should('include', 'title=NBA');
      cy.get('@searchRequest.all').should('have.length', 1);
    });
  });

  describe('Sport dropdown', () => {
    beforeEach(() => setupPage());

    it('opens the dropdown panel on trigger click', () => {
      getDropdownTrigger().click();
      getDropdownPanel().should('be.visible');
    });

    it('lists all sports from the API', () => {
      getDropdownTrigger().click();
      getDropdownOptions().should('have.length', SPORTS.length);
    });

    it('filters options by typing in the dropdown search', () => {
      getDropdownTrigger().click();
      getDropdownSearchInput().type('Basket');
      getDropdownOptions().should('have.length', 1);
      getDropdownOptions().should('contain', 'Basketball');
    });

    it('sends sport param when an option is selected', () => {
      cy.intercept('GET', '/api/events*', { body: eventsResponse([LIVE_EVENT]) }).as(
        'sportRequest'
      );
      getDropdownTrigger().click();
      getDropdownOptions().contains('Basketball').click();
      cy.wait('@sportRequest').its('request.url').should('include', 'sport=Basketball');
    });

    it('clears the sport param when the selected option is clicked again', () => {
      // Select Basketball
      cy.intercept('GET', '/api/events*', { body: eventsResponse([LIVE_EVENT]) }).as(
        'withSport'
      );
      getDropdownTrigger().click();
      getDropdownOptions().contains('Basketball').click();
      cy.wait('@withSport');

      // Deselect by clicking the same option
      cy.intercept('GET', '/api/events*', { body: eventsResponse() }).as('withoutSport');
      getDropdownTrigger().click();
      getDropdownOptions().contains('Basketball').click();
      cy.wait('@withoutSport').its('request.url').should('not.include', 'sport=');
    });
  });

  describe('Pagination', () => {
    beforeEach(() =>
      setupPage(
        eventsResponse([LIVE_EVENT, UPCOMING_EVENT, COMPLETED_EVENT], {
          total: 40,
          totalPages: 2,
        })
      )
    );

    it('shows the paginator when totalPages > 1', () => {
      getPaginatorNav().should('be.visible');
    });

    it('Previous button is disabled on page 1', () => {
      getPrevButton().should('be.disabled');
    });

    it('Next button is enabled on page 1', () => {
      getNextButton().should('not.be.disabled');
    });

    it('sends page=2 when Next is clicked', () => {
      cy.intercept('GET', '/api/events*', {
        body: eventsResponse([LIVE_EVENT, UPCOMING_EVENT, COMPLETED_EVENT], {
          total: 40,
          page: 2,
          totalPages: 2,
        }),
      }).as('page2');
      getNextButton().click();
      cy.wait('@page2').its('request.url').should('include', 'page=2');
    });

    it('sends page=1 when Previous is clicked after going to page 2', () => {
      cy.intercept('GET', '/api/events*', {
        body: eventsResponse([LIVE_EVENT, UPCOMING_EVENT, COMPLETED_EVENT], {
          total: 40,
          page: 2,
          totalPages: 2,
        }),
      }).as('page2');
      getNextButton().click();
      cy.wait('@page2');

      cy.intercept('GET', '/api/events*', {
        body: eventsResponse([LIVE_EVENT, UPCOMING_EVENT, COMPLETED_EVENT], {
          total: 40,
          page: 1,
          totalPages: 2,
        }),
      }).as('page1');
      getPrevButton().click();
      cy.wait('@page1').its('request.url').should('include', 'page=1');
    });
  });

  describe('Empty state', () => {
    beforeEach(() =>
      setupPage(eventsResponse([], { total: 0, totalPages: 0 }))
    );

    it('shows the empty state message when no events are returned', () => {
      getEmptyState().should('contain', 'No events match your filters.');
    });

    it('does not show event cards', () => {
      getEventCards().should('not.exist');
    });

    it('does not show the paginator', () => {
      cy.get('app-paginator nav').should('not.exist');
    });
  });
});
