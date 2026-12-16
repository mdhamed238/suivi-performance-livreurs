FROM maven:3-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q dependency:go-offline
COPY src ./src
# Les tests (Testcontainers) nécessitent Docker : ils se lancent hors image avec ./mvnw test.
RUN mvn -q -DskipTests package

FROM eclipse-temurin:21-jre
ENV TZ=Europe/Paris \
    JAVA_TOOL_OPTIONS=-Duser.timezone=Europe/Paris
WORKDIR /app
COPY --from=build /app/target/backend-*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
