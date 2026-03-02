describe('App shell', () => {
  beforeEach(() => {
    cy.intercept('GET', '/api/sports', { body: { sports: [] } });
    cy.intercept('GET', '/api/events*', {
      body: { data: [], meta: { total: 0, page: 1, pageSize: 20, totalPages: 0 } },
    });
  });

  it('loads the Events page at root path', () => {
    cy.visit('/');
    cy.get('.page-title').should('contain', 'Event Explorer');
  });

  it('redirects unknown paths to the Events page', () => {
    cy.visit('/unknown-route');
    cy.get('.page-title').should('contain', 'Event Explorer');
  });
});
