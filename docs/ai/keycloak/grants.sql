-- The user of the Data Gateway: it reads six tables, and none with passwords, sessions, tokens nor secrets
CREATE USER gateway_reader WITH PASSWORD 'gateway-demo';
GRANT USAGE ON SCHEMA public TO gateway_reader;
GRANT SELECT ON realm, user_entity, keycloak_group, keycloak_role, user_group_membership, user_role_mapping
  TO gateway_reader;
